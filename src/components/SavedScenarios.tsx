import React from 'react';
import { ArrowUpRight, Trash2 } from 'lucide-react';
import { SavedScenario, SWPInputs } from '../types/swp';
import { formatCompactCurrency, formatCurrency, formatDurationFromMonths } from '../utils/formatters';

interface SavedScenariosProps {
  scenarios: SavedScenario[];
  onLoadScenario: (inputs: SWPInputs) => void;
  onDeleteScenario: (id: string) => void;
  onTriggerSave: () => void;
}

export const SavedScenarios: React.FC<SavedScenariosProps> = ({
  scenarios,
  onLoadScenario,
  onDeleteScenario,
  onTriggerSave,
}) => {
  return (
    <section
      id="saved-plans"
      aria-label="Saved SWP scenarios"
      className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 sm:p-6 space-y-4"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Saved Scenarios
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Bookmark different withdrawal and inflation assumptions locally to compare outcomes
          </p>
        </div>
        <button
          type="button"
          onClick={onTriggerSave}
          className="px-3.5 py-2 sm:py-1.5 text-xs font-medium text-teal-700 dark:text-teal-300 bg-teal-50 dark:bg-teal-950/60 hover:bg-teal-100 dark:hover:bg-teal-900/60 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 self-start sm:self-auto"
        >
          Bookmark Current
        </button>
      </div>

      {scenarios.length === 0 ? (
        <div className="border border-dashed border-slate-200 dark:border-slate-800 rounded-lg p-6 text-center space-y-2">
          <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
            No saved scenarios yet
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
            Adjust your corpus, withdrawal rate, and inflation sliders, then save a snapshot to
            benchmark multiple plans side by side.
          </p>
        </div>
      ) : (
        <>
          {/* Mobile Stacked Cards (< 640px) */}
          <div className="sm:hidden divide-y divide-slate-100 dark:divide-slate-800">
            {scenarios.map((item) => (
              <div key={item.id} className="py-3.5 first:pt-1 last:pb-1 space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                      {item.name}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      {item.inputs.adjustWithdrawalForInflation
                        ? 'Inflation-adjusted'
                        : 'Fixed payout'}{' '}
                      · {item.inputs.years} yrs · {item.inputs.annualReturnRate}% /{' '}
                      {item.inputs.inflationRate}% inf.
                    </div>
                  </div>
                  <span
                    className={`text-xs font-medium shrink-0 ${
                      item.depletedMonth === null
                        ? 'text-emerald-700 dark:text-emerald-400'
                        : 'text-rose-700 dark:text-rose-400'
                    }`}
                  >
                    {item.depletedMonth === null
                      ? `Full ${item.inputs.years} yrs`
                      : `Depletes ${formatDurationFromMonths(item.depletedMonth)}`}
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-2 text-xs">
                  <div>
                    <div className="text-[11px] text-slate-400 dark:text-slate-500">Corpus</div>
                    <div className="font-mono tabular-nums text-slate-800 dark:text-slate-200">
                      {formatCompactCurrency(item.inputs.corpus, item.inputs.currency)}
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-slate-400 dark:text-slate-500">Year 1 Draw</div>
                    <div className="font-mono tabular-nums text-slate-800 dark:text-slate-200">
                      {formatCompactCurrency(item.inputs.monthlyWithdrawal, item.inputs.currency)}/mo
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-slate-400 dark:text-slate-500">Final</div>
                    <div className="font-mono tabular-nums font-medium text-slate-900 dark:text-slate-100">
                      {formatCompactCurrency(item.finalBalanceNominal, item.inputs.currency)}
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => onLoadScenario(item.inputs)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-teal-700 dark:text-teal-400 bg-teal-50 dark:bg-teal-950/50 rounded-md transition-colors cursor-pointer"
                  >
                    Load
                    <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    aria-label={`Delete ${item.name}`}
                    onClick={() => onDeleteScenario(item.id)}
                    className="p-2 text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 rounded-md transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Desktop Table (>= 640px) */}
          <div className="hidden sm:block overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead className="border-b border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-500 dark:text-slate-400">
                <tr>
                  <th className="py-2.5 pr-4 whitespace-nowrap">Scenario Name</th>
                  <th className="py-2.5 px-3 text-right whitespace-nowrap">Corpus</th>
                  <th className="py-2.5 px-3 text-right whitespace-nowrap">Year 1 Draw</th>
                  <th className="py-2.5 px-3 text-right whitespace-nowrap">Return / Inf.</th>
                  <th className="py-2.5 px-3 text-right whitespace-nowrap">Final Nominal</th>
                  <th className="py-2.5 px-3 text-right whitespace-nowrap">Longevity</th>
                  <th className="py-2.5 pl-3 text-right whitespace-nowrap">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                {scenarios.map((item) => (
                  <tr
                    key={item.id}
                    className="h-11 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
                  >
                    <td className="py-2 pr-4 font-medium text-slate-900 dark:text-slate-100 whitespace-nowrap">
                      <div>{item.name}</div>
                      <div className="text-[11px] font-normal text-slate-400 dark:text-slate-500">
                        {item.inputs.adjustWithdrawalForInflation
                          ? 'Inflation-adjusted'
                          : 'Fixed payout'}{' '}
                        · {item.inputs.years} yrs
                      </div>
                    </td>
                    <td className="py-2 px-3 text-right font-mono tabular-nums text-slate-700 dark:text-slate-300 whitespace-nowrap">
                      {formatCompactCurrency(item.inputs.corpus, item.inputs.currency)}
                    </td>
                    <td className="py-2 px-3 text-right font-mono tabular-nums text-slate-700 dark:text-slate-300 whitespace-nowrap">
                      {formatCurrency(item.inputs.monthlyWithdrawal, item.inputs.currency)}/mo
                    </td>
                    <td className="py-2 px-3 text-right font-mono tabular-nums text-slate-600 dark:text-slate-400 whitespace-nowrap">
                      {item.inputs.annualReturnRate}% / {item.inputs.inflationRate}%
                    </td>
                    <td className="py-2 px-3 text-right font-mono tabular-nums font-medium text-slate-900 dark:text-slate-100 whitespace-nowrap">
                      {formatCompactCurrency(item.finalBalanceNominal, item.inputs.currency)}
                    </td>
                    <td className="py-2 px-3 text-right whitespace-nowrap">
                      {item.depletedMonth === null ? (
                        <span className="text-emerald-700 dark:text-emerald-400 font-medium">
                          Full {item.inputs.years} yrs
                        </span>
                      ) : (
                        <span className="text-rose-700 dark:text-rose-400 font-medium">
                          Depletes {formatDurationFromMonths(item.depletedMonth)}
                        </span>
                      )}
                    </td>
                    <td className="py-2 pl-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => onLoadScenario(item.inputs)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-teal-700 dark:text-teal-400 hover:bg-teal-50 dark:hover:bg-teal-950/60 rounded-md transition-colors cursor-pointer"
                        >
                          Load
                          <ArrowUpRight className="w-3 h-3" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          aria-label={`Delete ${item.name}`}
                          onClick={() => onDeleteScenario(item.id)}
                          className="p-1.5 text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 rounded-md transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </section>
  );
};
