import React, { useMemo, useState } from 'react';
import { ChevronDown, ChevronRight, Download, Search } from 'lucide-react';
import { AnnualLedgerRow, CurrencyCode, ValueDisplayMode } from '../types/swp';
import { formatCompactCurrency, formatCurrency } from '../utils/formatters';

interface CashflowScheduleProps {
  annualRows: AnnualLedgerRow[];
  currency: CurrencyCode;
  displayMode: ValueDisplayMode;
}

const MONTH_NAMES = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

export const CashflowSchedule: React.FC<CashflowScheduleProps> = ({
  annualRows,
  currency,
  displayMode,
}) => {
  const [expandedYears, setExpandedYears] = useState<Set<number>>(new Set());
  const [yearFilter, setYearFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'depleted'>('all');

  const isReal = displayMode === 'real';

  const filteredRows = useMemo(() => {
    return annualRows.filter((row) => {
      if (statusFilter === 'active' && row.isDepleted) return false;
      if (statusFilter === 'depleted' && !row.isDepleted) return false;
      if (yearFilter.trim() !== '') {
        const query = yearFilter.trim().toLowerCase();
        const yrText = `year ${row.year}`;
        if (!yrText.includes(query) && !String(row.year).includes(query)) {
          return false;
        }
      }
      return true;
    });
  }, [annualRows, statusFilter, yearFilter]);

  const toggleYear = (year: number) => {
    setExpandedYears((prev) => {
      const next = new Set(prev);
      if (next.has(year)) {
        next.delete(year);
      } else {
        next.add(year);
      }
      return next;
    });
  };

  const handleExportCSV = () => {
    const headers = [
      'Year',
      'Opening Balance',
      'Monthly Withdrawal (Nominal)',
      'Monthly Withdrawal (Today Value)',
      'Annual Withdrawn (Nominal)',
      'Annual Withdrawn (Today Value)',
      'Annual Returns Earned',
      'Closing Balance (Nominal)',
      'Closing Balance (Today Value)',
      'Inflation Factor',
      'Status',
    ];

    const lines = annualRows.map((r) => [
      r.year,
      r.openingBalance.toFixed(2),
      r.monthlyWithdrawalThisYear.toFixed(2),
      r.realMonthlyWithdrawalThisYear.toFixed(2),
      r.annualWithdrawn.toFixed(2),
      r.realAnnualWithdrawn.toFixed(2),
      r.annualReturns.toFixed(2),
      r.closingBalance.toFixed(2),
      r.realClosingBalance.toFixed(2),
      r.inflationFactor.toFixed(4),
      r.isDepleted ? 'Depleted' : 'Active',
    ]);

    const csvContent = [headers.join(','), ...lines.map((line) => line.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `meridian-swp-schedule-${currency.toLowerCase()}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <section
      id="schedule"
      aria-label="Year-by-year cashflow schedule"
      className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden"
    >
      <div className="p-4 sm:p-6 border-b border-slate-200 dark:border-slate-800 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Year-by-Year Withdrawal Schedule
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Tap any year to inspect its 12-month ledger ·{' '}
            {isReal ? "Today's purchasing power" : 'Nominal currency'}
          </p>
        </div>

        <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2.5 sm:gap-3">
          <div className="relative flex-1 sm:flex-initial">
            <Search
              className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="text"
              value={yearFilter}
              onChange={(e) => setYearFilter(e.target.value)}
              placeholder="Filter year (e.g. 12)"
              aria-label="Filter schedule by year"
              className="pl-8 pr-3 py-2 sm:py-1.5 w-full sm:w-44 text-xs bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600"
            />
          </div>

          <div className="flex items-center justify-between sm:justify-start gap-2.5">
            <div className="grid grid-cols-3 sm:inline-flex items-center gap-1 p-0.5 bg-slate-100 dark:bg-slate-800 rounded-lg flex-1 sm:flex-initial">
              {(['all', 'active', 'depleted'] as const).map((status) => (
                <button
                  key={status}
                  type="button"
                  onClick={() => setStatusFilter(status)}
                  className={`px-2.5 py-1.5 sm:py-1 text-xs font-medium rounded-md capitalize transition-colors cursor-pointer whitespace-nowrap ${
                    statusFilter === status
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  {status}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={handleExportCSV}
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 sm:py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              CSV
            </button>
          </div>
        </div>
      </div>

      {filteredRows.length === 0 ? (
        <div className="p-8 sm:p-10 text-center space-y-3">
          <p className="text-sm text-slate-600 dark:text-slate-400">
            No schedule years match your current filter.
          </p>
          <button
            type="button"
            onClick={() => {
              setYearFilter('');
              setStatusFilter('all');
            }}
            className="px-3.5 py-2 text-xs font-medium text-teal-700 dark:text-teal-400 bg-teal-50 dark:bg-teal-950/50 rounded-lg hover:bg-teal-100 dark:hover:bg-teal-900/50 transition-colors cursor-pointer"
          >
            Clear Filters
          </button>
        </div>
      ) : (
        <>
          {/* Mobile Expandable Card List (< 640px) */}
          <div className="sm:hidden divide-y divide-slate-100 dark:divide-slate-800 max-h-[540px] overflow-y-auto">
            {filteredRows.map((row) => {
              const isExpanded = expandedYears.has(row.year);
              const monthlyDraw = isReal
                ? row.realMonthlyWithdrawalThisYear
                : row.monthlyWithdrawalThisYear;
              const annualWithdrawn = isReal ? row.realAnnualWithdrawn : row.annualWithdrawn;
              const closingBalance = isReal ? row.realClosingBalance : row.closingBalance;
              const returnsDisplay = isReal ? row.realAnnualReturns : row.annualReturns;

              return (
                <div key={row.year} className="bg-white dark:bg-slate-900">
                  <button
                    type="button"
                    aria-expanded={isExpanded}
                    onClick={() => toggleYear(row.year)}
                    className="w-full text-left p-4 space-y-2.5 hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors cursor-pointer"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-900 dark:text-slate-100 font-mono tabular-nums">
                        {isExpanded ? (
                          <ChevronDown className="w-4 h-4 text-slate-400" aria-hidden="true" />
                        ) : (
                          <ChevronRight className="w-4 h-4 text-slate-400" aria-hidden="true" />
                        )}
                        Year {row.year}
                      </span>
                      <span
                        className={`text-xs font-medium ${
                          row.isDepleted
                            ? 'text-rose-700 dark:text-rose-400'
                            : 'text-emerald-700 dark:text-emerald-400'
                        }`}
                      >
                        {row.isDepleted ? 'Depleted' : 'Funded'}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs">
                      <div className="flex justify-between gap-2">
                        <span className="text-slate-500 dark:text-slate-400">Draw/mo</span>
                        <span className="font-mono tabular-nums text-slate-900 dark:text-slate-100">
                          {formatCompactCurrency(monthlyDraw, currency)}
                        </span>
                      </div>
                      <div className="flex justify-between gap-2">
                        <span className="text-slate-500 dark:text-slate-400">Closing</span>
                        <span className="font-mono tabular-nums font-medium text-slate-900 dark:text-slate-100">
                          {formatCompactCurrency(closingBalance, currency)}
                        </span>
                      </div>
                      <div className="flex justify-between gap-2">
                        <span className="text-slate-500 dark:text-slate-400">Annual</span>
                        <span className="font-mono tabular-nums text-slate-600 dark:text-slate-300">
                          {formatCompactCurrency(annualWithdrawn, currency)}
                        </span>
                      </div>
                      <div className="flex justify-between gap-2">
                        <span className="text-slate-500 dark:text-slate-400">Returns</span>
                        <span className="font-mono tabular-nums text-teal-700 dark:text-teal-400">
                          +{formatCompactCurrency(returnsDisplay, currency)}
                        </span>
                      </div>
                    </div>
                  </button>

                  {isExpanded && (
                    <div className="bg-slate-50 dark:bg-slate-950/60 border-t border-slate-100 dark:border-slate-800 px-4 py-2.5 divide-y divide-slate-100 dark:divide-slate-800/60 text-[11px]">
                      {row.months.map((m) => (
                        <div
                          key={m.monthIndex}
                          className="py-1.5 flex items-center justify-between gap-2 font-mono tabular-nums"
                        >
                          <span className="font-sans text-slate-600 dark:text-slate-400">
                            {MONTH_NAMES[m.monthOfYear - 1]} (Mo {m.monthIndex})
                          </span>
                          <span className="text-slate-700 dark:text-slate-300">
                            -{formatCompactCurrency(isReal ? m.realWithdrawal : m.actualWithdrawal, currency)}
                          </span>
                          <span className="font-medium text-slate-900 dark:text-slate-100">
                            {formatCompactCurrency(isReal ? m.realClosingBalance : m.closingBalance, currency)}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Desktop & Tablet Table (>= 640px) */}
          <div className="hidden sm:block overflow-x-auto max-h-[520px] overflow-y-auto">
            <table className="w-full border-collapse text-left">
              <thead className="sticky top-0 z-10 bg-slate-50 dark:bg-slate-800/95 border-b border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-500 dark:text-slate-400">
                <tr>
                  <th className="py-2.5 pl-5 pr-3 whitespace-nowrap">Year</th>
                  <th className="py-2.5 px-3 text-right whitespace-nowrap">Opening Balance</th>
                  <th className="py-2.5 px-3 text-right whitespace-nowrap">Monthly Draw</th>
                  <th className="py-2.5 px-3 text-right whitespace-nowrap">Annual Withdrawn</th>
                  <th className="py-2.5 px-3 text-right whitespace-nowrap">Returns Earned</th>
                  <th className="py-2.5 px-3 text-right whitespace-nowrap">Closing Balance</th>
                  <th className="py-2.5 pl-3 pr-5 text-right whitespace-nowrap">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 text-xs">
                {filteredRows.map((row) => {
                  const isExpanded = expandedYears.has(row.year);
                  const monthlyDraw = isReal
                    ? row.realMonthlyWithdrawalThisYear
                    : row.monthlyWithdrawalThisYear;
                  const annualWithdrawn = isReal ? row.realAnnualWithdrawn : row.annualWithdrawn;
                  const closingBalance = isReal ? row.realClosingBalance : row.closingBalance;
                  const openingDisplay = isReal
                    ? row.realOpeningBalance
                    : row.openingBalance;
                  const returnsDisplay = isReal
                    ? row.realAnnualReturns
                    : row.annualReturns;

                  return (
                    <React.Fragment key={row.year}>
                      <tr
                        onClick={() => toggleYear(row.year)}
                        className="h-10 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors cursor-pointer"
                      >
                        <td className="py-2 pl-5 pr-3 font-medium text-slate-900 dark:text-slate-100 whitespace-nowrap">
                          <button
                            type="button"
                            aria-expanded={isExpanded}
                            onClick={(e) => {
                              e.stopPropagation();
                              toggleYear(row.year);
                            }}
                            className="inline-flex items-center gap-1.5 text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 rounded-sm"
                          >
                            {isExpanded ? (
                              <ChevronDown className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
                            ) : (
                              <ChevronRight
                                className="w-3.5 h-3.5 text-slate-400"
                                aria-hidden="true"
                              />
                            )}
                            <span className="font-mono tabular-nums">Year {row.year}</span>
                          </button>
                        </td>
                        <td className="py-2 px-3 text-right font-mono tabular-nums text-slate-600 dark:text-slate-300 whitespace-nowrap">
                          {formatCurrency(openingDisplay, currency)}
                        </td>
                        <td className="py-2 px-3 text-right font-mono tabular-nums text-slate-900 dark:text-slate-100 whitespace-nowrap">
                          {formatCurrency(monthlyDraw, currency)}
                        </td>
                        <td className="py-2 px-3 text-right font-mono tabular-nums text-slate-700 dark:text-slate-300 whitespace-nowrap">
                          {formatCurrency(annualWithdrawn, currency)}
                        </td>
                        <td className="py-2 px-3 text-right font-mono tabular-nums text-teal-700 dark:text-teal-400 whitespace-nowrap">
                          +{formatCurrency(returnsDisplay, currency)}
                        </td>
                        <td className="py-2 px-3 text-right font-mono tabular-nums font-medium text-slate-900 dark:text-slate-100 whitespace-nowrap">
                          {formatCurrency(closingBalance, currency)}
                        </td>
                        <td className="py-2 pl-3 pr-5 text-right whitespace-nowrap">
                          <span
                            className={
                              row.isDepleted
                                ? 'text-rose-700 dark:text-rose-400 font-medium'
                                : 'text-emerald-700 dark:text-emerald-400 font-medium'
                            }
                          >
                            {row.isDepleted ? 'Depleted' : 'Funded'}
                          </span>
                        </td>
                      </tr>

                      {isExpanded && (
                        <tr className="bg-slate-50/70 dark:bg-slate-950/60">
                          <td colSpan={7} className="p-0">
                            <div className="px-8 py-3 border-y border-slate-100 dark:border-slate-800">
                              <table className="w-full text-[11px] border-collapse">
                                <thead>
                                  <tr className="text-slate-400 dark:text-slate-500 border-b border-slate-200/70 dark:border-slate-800">
                                    <th className="py-1.5 text-left font-medium">Month</th>
                                    <th className="py-1.5 text-right font-medium">Opening</th>
                                    <th className="py-1.5 text-right font-medium">Withdrawal</th>
                                    <th className="py-1.5 text-right font-medium">Returns</th>
                                    <th className="py-1.5 text-right font-medium">Closing</th>
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/50 font-mono tabular-nums">
                                  {row.months.map((m) => (
                                    <tr key={m.monthIndex} className="h-7">
                                      <td className="py-1 text-slate-600 dark:text-slate-400 font-sans">
                                        {MONTH_NAMES[m.monthOfYear - 1]} (Mo {m.monthIndex})
                                      </td>
                                      <td className="py-1 text-right text-slate-600 dark:text-slate-400">
                                        {formatCurrency(
                                          isReal ? m.realOpeningBalance : m.openingBalance,
                                          currency
                                        )}
                                      </td>
                                      <td className="py-1 text-right text-slate-800 dark:text-slate-200">
                                        {formatCurrency(
                                          isReal ? m.realWithdrawal : m.actualWithdrawal,
                                          currency
                                        )}
                                      </td>
                                      <td className="py-1 text-right text-teal-700 dark:text-teal-400">
                                        +{formatCurrency(
                                          isReal
                                            ? m.returnsEarned / m.inflationFactor
                                            : m.returnsEarned,
                                          currency
                                        )}
                                      </td>
                                      <td className="py-1 text-right text-slate-900 dark:text-slate-100 font-medium">
                                        {formatCurrency(
                                          isReal ? m.realClosingBalance : m.closingBalance,
                                          currency
                                        )}
                                      </td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}
    </section>
  );
};
