import React, { useEffect, useMemo, useState } from 'react';
import { Moon, Sun, X } from 'lucide-react';
import { CashflowSchedule } from './components/CashflowSchedule';
import { Header } from './components/Header';
import { ParameterPanel } from './components/ParameterPanel';
import { ProjectionCharts } from './components/ProjectionCharts';
import { SavedScenarios } from './components/SavedScenarios';
import { SummaryCards } from './components/SummaryCards';
import {
  CurrencyCode,
  SavedScenario,
  SWPInputs,
  ValueDisplayMode,
} from './types/swp';
import { CURRENCIES } from './utils/formatters';
import { calculateSWP } from './utils/swpCalculator';

const STORAGE_SCENARIOS_KEY = 'meridian_swp_scenarios_v1';
const STORAGE_THEME_KEY = 'meridian_swp_theme_v1';

const DEFAULT_INPUTS: SWPInputs = {
  currency: 'INR',
  corpus: 5000000,
  monthlyWithdrawal: 35000,
  annualReturnRate: 10.5,
  inflationRate: 6.0,
  years: 25,
  adjustWithdrawalForInflation: true,
  withdrawalTiming: 'end',
};

export default function App() {
  const [inputs, setInputs] = useState<SWPInputs>(DEFAULT_INPUTS);
  const [displayMode, setDisplayMode] = useState<ValueDisplayMode>('nominal');
  const [isDark, setIsDark] = useState<boolean>(() => {
    try {
      return localStorage.getItem(STORAGE_THEME_KEY) === 'dark';
    } catch {
      return false;
    }
  });

  const [scenarios, setScenarios] = useState<SavedScenario[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_SCENARIOS_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];
      return parsed.filter(
        (s): s is SavedScenario =>
          s &&
          typeof s.id === 'string' &&
          typeof s.name === 'string' &&
          s.inputs &&
          typeof s.inputs.corpus === 'number' &&
          s.inputs.currency in CURRENCIES
      );
    } catch {
      return [];
    }
  });

  const [saveModalOpen, setSaveModalOpen] = useState(false);
  const [scenarioName, setScenarioName] = useState('');

  useEffect(() => {
    if (!saveModalOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSaveModalOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [saveModalOpen]);

  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem(STORAGE_THEME_KEY, isDark ? 'dark' : 'light');
    } catch {
      // Ignore storage failures
    }
  }, [isDark]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_SCENARIOS_KEY, JSON.stringify(scenarios));
    } catch {
      // Ignore storage failures
    }
  }, [scenarios]);

  const result = useMemo(() => calculateSWP(inputs), [inputs]);

  const handleInputChange = <K extends keyof SWPInputs>(
    key: K,
    value: SWPInputs[K]
  ) => {
    setInputs((prev) => ({ ...prev, [key]: value }));
  };

  const handleCurrencyChange = (nextCurrency: CurrencyCode) => {
    setInputs((prev) => {
      if (prev.currency === nextCurrency) return prev;
      const prevCfg = CURRENCIES[prev.currency];
      const nextCfg = CURRENCIES[nextCurrency];
      const ratio = nextCfg.defaultCorpus / prevCfg.defaultCorpus;

      const scaledCorpus = Math.max(
        nextCfg.corpusStep,
        Math.round((prev.corpus * ratio) / nextCfg.corpusStep) * nextCfg.corpusStep
      );
      const scaledWithdrawal = Math.max(
        0,
        Math.round((prev.monthlyWithdrawal * ratio) / nextCfg.withdrawalStep) *
          nextCfg.withdrawalStep
      );

      return {
        ...prev,
        currency: nextCurrency,
        corpus: scaledCorpus,
        monthlyWithdrawal: scaledWithdrawal,
      };
    });
  };

  const applyPreset = (preset: 'conservative' | 'balanced' | 'stress') => {
    if (preset === 'conservative') {
      setInputs((prev) => ({
        ...prev,
        monthlyWithdrawal: Math.max(0, Math.round((prev.corpus * 0.04) / 12)),
        annualReturnRate: 9.0,
        inflationRate: 5.5,
        adjustWithdrawalForInflation: true,
      }));
    } else if (preset === 'balanced') {
      setInputs((prev) => ({
        ...prev,
        annualReturnRate: 10.5,
        inflationRate: 6.0,
        adjustWithdrawalForInflation: true,
      }));
    } else {
      setInputs((prev) => ({
        ...prev,
        annualReturnRate: 8.5,
        inflationRate: 7.5,
        adjustWithdrawalForInflation: true,
      }));
    }
  };

  const activePreset =
    inputs.adjustWithdrawalForInflation &&
    inputs.annualReturnRate === 9.0 &&
    inputs.inflationRate === 5.5 &&
    Math.abs(inputs.monthlyWithdrawal - Math.round((inputs.corpus * 0.04) / 12)) <= 1
      ? 'conservative'
      : inputs.adjustWithdrawalForInflation &&
          inputs.annualReturnRate === 10.5 &&
          inputs.inflationRate === 6.0
        ? 'balanced'
        : inputs.adjustWithdrawalForInflation &&
            inputs.annualReturnRate === 8.5 &&
            inputs.inflationRate === 7.5
          ? 'stress'
          : null;

  const handleReset = () => {
    const cfg = CURRENCIES[inputs.currency];
    setInputs({
      ...DEFAULT_INPUTS,
      currency: inputs.currency,
      corpus: cfg.defaultCorpus,
      monthlyWithdrawal: cfg.defaultWithdrawal,
    });
  };

  const openSaveDialog = () => {
    setScenarioName(`Plan ${scenarios.length + 1} (${inputs.inflationRate}% inf.)`);
    setSaveModalOpen(true);
  };

  const handleConfirmSave = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = scenarioName.trim() || `Plan ${scenarios.length + 1}`;
    const newScenario: SavedScenario = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      name: trimmed,
      createdAt: new Date().toISOString(),
      inputs: { ...inputs },
      finalBalanceNominal: result.summary.finalBalanceNominal,
      finalBalanceReal: result.summary.finalBalanceReal,
      totalWithdrawnNominal: result.summary.totalWithdrawnNominal,
      depletedMonth: result.summary.depletedMonth,
    };
    setScenarios((prev) => [newScenario, ...prev]);
    setSaveModalOpen(false);
  };

  const handleDeleteScenario = (id: string) => {
    setScenarios((prev) => prev.filter((s) => s.id !== id));
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 overflow-x-clip">
      <Header onSaveScenario={openSaveDialog} />

      <main
        id="calculator"
        className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-8 space-y-5 sm:space-y-6"
      >
        {/* Workspace Toolbar & Title */}
        <div className="flex flex-col xl:flex-row xl:items-end justify-between gap-4 sm:gap-5 pb-4 sm:pb-3 border-b border-slate-200 dark:border-slate-800">
          <div className="space-y-1.5 max-w-2xl">
            <h1 className="text-xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100 text-balance">
              Systematic Withdrawal Plan with Inflation
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
              Model inflation-indexed payouts, real purchasing power, and portfolio longevity over your retirement horizon.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2.5 sm:gap-3">
            {/* Presets */}
            <div className="grid grid-cols-3 sm:inline-flex items-center gap-1 p-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg">
              <button
                type="button"
                onClick={() => applyPreset('conservative')}
                className={`px-2.5 py-2 sm:py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                  activePreset === 'conservative'
                    ? 'bg-teal-50 dark:bg-teal-950/60 text-teal-800 dark:text-teal-300'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                4% Rule
              </button>
              <button
                type="button"
                onClick={() => applyPreset('balanced')}
                className={`px-2.5 py-2 sm:py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                  activePreset === 'balanced'
                    ? 'bg-teal-50 dark:bg-teal-950/60 text-teal-800 dark:text-teal-300'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                Balanced
              </button>
              <button
                type="button"
                onClick={() => applyPreset('stress')}
                className={`px-2.5 py-2 sm:py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                  activePreset === 'stress'
                    ? 'bg-teal-50 dark:bg-teal-950/60 text-teal-800 dark:text-teal-300'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                High Inflation
              </button>
            </div>

            <div className="flex items-center gap-2.5">
              {/* Display Mode Toggle: Nominal vs Today's Purchasing Power */}
              <div
                role="group"
                aria-label="Value display mode"
                className="grid grid-cols-2 sm:inline-flex items-center gap-1 p-1 bg-slate-200/70 dark:bg-slate-800 rounded-lg flex-1 sm:flex-initial"
              >
                <button
                  type="button"
                  onClick={() => setDisplayMode('nominal')}
                  className={`px-2.5 sm:px-3 py-2 sm:py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                    displayMode === 'nominal'
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  Nominal Value
                </button>
                <button
                  type="button"
                  onClick={() => setDisplayMode('real')}
                  className={`px-2.5 sm:px-3 py-2 sm:py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                    displayMode === 'real'
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  Today&apos;s Power
                </button>
              </div>

              {/* Currency Selector */}
              <select
                aria-label="Currency"
                value={inputs.currency}
                onChange={(e) => handleCurrencyChange(e.target.value as CurrencyCode)}
                className="px-2.5 sm:px-3 py-2 text-xs font-medium bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600 cursor-pointer shrink-0"
              >
                {Object.values(CURRENCIES).map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.code} ({c.symbol})
                  </option>
                ))}
              </select>

              {/* Theme Switcher */}
              <button
                type="button"
                onClick={() => setIsDark((prev) => !prev)}
                aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
                className="p-2.5 sm:p-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-slate-100 rounded-lg transition-colors cursor-pointer shrink-0"
              >
                {isDark ? (
                  <Sun className="w-4 h-4" aria-hidden="true" />
                ) : (
                  <Moon className="w-4 h-4" aria-hidden="true" />
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Main Responsive Grid: Mobile puts SummaryCards first above Parameters; Desktop uses 2-column layout */}
        <div className="grid grid-cols-1 lg:grid-cols-[370px_minmax(0,1fr)] xl:grid-cols-[390px_minmax(0,1fr)] gap-5 sm:gap-6 items-start">
          <div className="order-1 lg:order-none lg:col-start-2 lg:row-start-1 min-w-0">
            <SummaryCards
              summary={result.summary}
              currency={inputs.currency}
              years={inputs.years}
              displayMode={displayMode}
            />
          </div>

          <div className="order-2 lg:order-none lg:col-start-1 lg:row-start-1 lg:row-span-4 lg:sticky lg:top-22 min-w-0">
            <ParameterPanel
              inputs={inputs}
              maxSustainableMonthly={result.summary.maxSustainableMonthlyWithdrawal}
              onChange={handleInputChange}
              onReset={handleReset}
            />
          </div>

          <div className="order-3 lg:order-none lg:col-start-2 lg:row-start-2 min-w-0">
            <ProjectionCharts
              inputs={inputs}
              result={result}
              displayMode={displayMode}
            />
          </div>

          <div className="order-4 lg:order-none lg:col-start-2 lg:row-start-3 min-w-0">
            <CashflowSchedule
              annualRows={result.annualRows}
              currency={inputs.currency}
              displayMode={displayMode}
            />
          </div>

          <div className="order-5 lg:order-none lg:col-start-2 lg:row-start-4 min-w-0">
            <SavedScenarios
              scenarios={scenarios}
              onLoadScenario={(loaded) => setInputs(loaded)}
              onDeleteScenario={handleDeleteScenario}
              onTriggerSave={openSaveDialog}
            />
          </div>
        </div>
      </main>

      <footer className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 mt-12">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500 dark:text-slate-400">
          <span>
            Meridian SWP · Effective monthly compounding (1 + r)^(1/12) - 1 · Annual inflation step-up
          </span>
          <span>Projections are mathematical simulations for planning purposes only.</span>
        </div>
      </footer>

      {/* Save Scenario Dialog */}
      {saveModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="save-scenario-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setSaveModalOpen(false);
          }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/50 backdrop-blur-xs"
        >
          <div className="w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4 shadow-lg">
            <div className="flex items-center justify-between">
              <h3
                id="save-scenario-title"
                className="text-base font-semibold text-slate-900 dark:text-slate-100"
              >
                Save SWP Scenario
              </h3>
              <button
                type="button"
                aria-label="Close dialog"
                onClick={() => setSaveModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded-md cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <form onSubmit={handleConfirmSave} className="space-y-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="scenario-name-input"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300"
                >
                  Scenario Name
                </label>
                <input
                  id="scenario-name-input"
                  type="text"
                  autoFocus
                  maxLength={60}
                  value={scenarioName}
                  onChange={(e) => setScenarioName(e.target.value)}
                  placeholder="e.g. Early Retirement 6% Inflation"
                  className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600"
                />
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setSaveModalOpen(false)}
                  className="px-4 py-2 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-medium text-white bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 rounded-lg transition-colors cursor-pointer"
                >
                  Save Plan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
