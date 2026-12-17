import React from 'react';
import { RotateCcw } from 'lucide-react';
import { SWPInputs, WithdrawalTiming } from '../types/swp';
import { CURRENCIES, formatCompactCurrency, formatCurrency } from '../utils/formatters';

interface ParameterPanelProps {
  inputs: SWPInputs;
  maxSustainableMonthly: number;
  onChange: <K extends keyof SWPInputs>(key: K, value: SWPInputs[K]) => void;
  onReset: () => void;
}

interface NumericControlProps {
  id: string;
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  prefix?: string;
  suffix?: string;
  helperText?: string;
  onChange: (val: number) => void;
}

const NumericSliderControl: React.FC<NumericControlProps> = ({
  id,
  label,
  value,
  min,
  max,
  step,
  prefix,
  suffix,
  helperText,
  onChange,
}) => {
  const [isFocused, setIsFocused] = React.useState(false);
  const [draft, setDraft] = React.useState<string>(() =>
    Number.isFinite(value) ? String(value) : '0'
  );

  React.useEffect(() => {
    if (!isFocused) {
      setDraft(Number.isFinite(value) ? String(value) : '0');
    }
  }, [value, isFocused]);

  const clampedForSlider = Math.min(max, Math.max(min, Number.isFinite(value) ? value : min));
  const pct = max > min ? ((clampedForSlider - min) / (max - min)) * 100 : 0;

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between gap-3">
        <label
          htmlFor={id}
          className="text-sm font-medium text-slate-700 dark:text-slate-200"
        >
          {label}
        </label>
        <div className="relative flex items-center">
          {prefix && (
            <span className="absolute left-2.5 text-xs font-mono text-slate-500 dark:text-slate-400 pointer-events-none select-none">
              {prefix}
            </span>
          )}
          <input
            id={id}
            type="number"
            min={0}
            step={step}
            value={isFocused ? draft : Number.isFinite(value) ? value : 0}
            onFocus={() => {
              setIsFocused(true);
              setDraft(Number.isFinite(value) ? String(value) : '0');
            }}
            onChange={(e) => {
              const raw = e.target.value;
              setDraft(raw);
              if (raw.trim() === '') return;
              const parsed = parseFloat(raw);
              if (Number.isFinite(parsed) && parsed >= 0) {
                onChange(parsed);
              }
            }}
            onBlur={() => {
              setIsFocused(false);
              const parsed = parseFloat(draft);
              const safeVal = Number.isFinite(parsed) ? Math.max(0, parsed) : 0;
              onChange(safeVal);
              setDraft(String(safeVal));
            }}
            className={`w-28 sm:w-32 py-2 sm:py-1.5 text-right text-sm font-mono font-medium tabular-nums bg-slate-50 dark:bg-slate-800/70 text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600 focus:border-transparent ${
              prefix ? 'pl-6 pr-2.5' : suffix ? 'pl-2.5 pr-7' : 'px-2.5'
            }`}
          />
          {suffix && (
            <span className="absolute right-2.5 text-xs font-mono text-slate-500 dark:text-slate-400 pointer-events-none select-none">
              {suffix}
            </span>
          )}
        </div>
      </div>

      <div className="py-1">
        <input
          type="range"
          aria-label={`${label} slider`}
          min={min}
          max={max}
          step={step}
          value={clampedForSlider}
          onChange={(e) => onChange(parseFloat(e.target.value))}
          style={{
            background: `linear-gradient(to right, #0f766e 0%, #0f766e ${pct}%, var(--slider-track, #e2e8f0) ${pct}%, var(--slider-track, #e2e8f0) 100%)`,
          }}
          className="w-full swp-slider [--slider-track:#e2e8f0] dark:[--slider-track:#334155]"
        />
      </div>

      {helperText && (
        <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
          <span>{helperText}</span>
        </div>
      )}
    </div>
  );
};

export const ParameterPanel: React.FC<ParameterPanelProps> = ({
  inputs,
  maxSustainableMonthly,
  onChange,
  onReset,
}) => {
  const cfg = CURRENCIES[inputs.currency];
  const annualDrawPct =
    inputs.corpus > 0 ? ((inputs.monthlyWithdrawal * 12) / inputs.corpus) * 100 : 0;

  return (
    <aside
      id="plan-parameters"
      aria-label="SWP calculation inputs"
      className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 sm:p-6 space-y-5 sm:space-y-6"
    >
      <div className="flex items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Plan Parameters
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Adjust capital, withdrawal, return, and inflation
          </p>
        </div>
        <button
          type="button"
          onClick={onReset}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-slate-100 px-2.5 py-2 rounded-md hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
          Reset
        </button>
      </div>

      <div className="border-t border-slate-100 dark:border-slate-800 pt-5 space-y-5">
        <NumericSliderControl
          id="input-corpus"
          label="Initial Corpus"
          value={inputs.corpus}
          min={cfg.corpusStep}
          max={cfg.maxCorpus}
          step={cfg.corpusStep}
          prefix={cfg.symbol}
          helperText={`Formatted: ${formatCompactCurrency(inputs.corpus, inputs.currency)}`}
          onChange={(val) => onChange('corpus', val)}
        />

        <div>
          <NumericSliderControl
            id="input-withdrawal"
            label="Monthly Withdrawal"
            value={inputs.monthlyWithdrawal}
            min={0}
            max={cfg.maxWithdrawal}
            step={cfg.withdrawalStep}
            prefix={cfg.symbol}
            helperText={`Initial annual draw: ${annualDrawPct.toFixed(1)}% of corpus`}
            onChange={(val) => onChange('monthlyWithdrawal', val)}
          />
          {maxSustainableMonthly > 0 &&
            Math.abs(inputs.monthlyWithdrawal - maxSustainableMonthly) > cfg.withdrawalStep && (
              <button
                type="button"
                onClick={() => onChange('monthlyWithdrawal', maxSustainableMonthly)}
                className="mt-1.5 py-1 text-xs font-medium text-teal-700 dark:text-teal-400 hover:underline cursor-pointer text-left"
              >
                Use max sustainable ({formatCurrency(maxSustainableMonthly, inputs.currency)}/mo)
              </button>
            )}
        </div>

        <NumericSliderControl
          id="input-return"
          label="Expected Return (p.a.)"
          value={inputs.annualReturnRate}
          min={1}
          max={25}
          step={0.5}
          suffix="%"
          helperText="Effective annual compounding rate"
          onChange={(val) => onChange('annualReturnRate', Math.min(40, val))}
        />

        <NumericSliderControl
          id="input-inflation"
          label="Annual Inflation Rate"
          value={inputs.inflationRate}
          min={0}
          max={15}
          step={0.5}
          suffix="%"
          helperText={`Real return: ${(((1 + inputs.annualReturnRate / 100) / (1 + inputs.inflationRate / 100) - 1) * 100).toFixed(2)}% p.a.`}
          onChange={(val) => onChange('inflationRate', Math.min(25, val))}
        />

        <NumericSliderControl
          id="input-years"
          label="Time Horizon"
          value={inputs.years}
          min={1}
          max={50}
          step={1}
          suffix="yrs"
          helperText={`${inputs.years * 12} monthly withdrawals`}
          onChange={(val) => onChange('years', Math.max(1, Math.min(60, Math.round(val))))}
        />
      </div>

      <div className="border-t border-slate-100 dark:border-slate-800 pt-5 space-y-4">
        <div className="space-y-2">
          <span className="block text-sm font-medium text-slate-700 dark:text-slate-200">
            Inflation Adjustment Mode
          </span>
          <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
            <button
              type="button"
              onClick={() => onChange('adjustWithdrawalForInflation', true)}
              className={`px-2 sm:px-3 py-2 text-[11px] sm:text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap truncate ${
                inputs.adjustWithdrawalForInflation
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              Inflation-Adjusted
            </button>
            <button
              type="button"
              onClick={() => onChange('adjustWithdrawalForInflation', false)}
              className={`px-2 sm:px-3 py-2 text-[11px] sm:text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap truncate ${
                !inputs.adjustWithdrawalForInflation
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              Fixed Amount
            </button>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
            {inputs.adjustWithdrawalForInflation
              ? `Monthly payout increases by ${inputs.inflationRate}% each year to maintain constant purchasing power.`
              : `Monthly payout stays fixed at ${formatCurrency(inputs.monthlyWithdrawal, inputs.currency)}; real purchasing power declines with inflation.`}
          </p>
        </div>

        <div className="space-y-2">
          <span className="block text-sm font-medium text-slate-700 dark:text-slate-200">
            Withdrawal Timing
          </span>
          <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
            {(['end', 'start'] as WithdrawalTiming[]).map((timing) => (
              <button
                key={timing}
                type="button"
                onClick={() => onChange('withdrawalTiming', timing)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap truncate ${
                  inputs.withdrawalTiming === timing
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                {timing === 'end' ? 'End of Month' : 'Start of Month'}
              </button>
            ))}
          </div>
        </div>
      </div>
    </aside>
  );
};
