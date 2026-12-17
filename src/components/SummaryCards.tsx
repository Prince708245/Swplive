import React from 'react';
import { AlertTriangle, CheckCircle2, XCircle } from 'lucide-react';
import { CurrencyCode, SWPSummary, ValueDisplayMode } from '../types/swp';
import { formatCompactCurrency, formatCurrency, formatDurationFromMonths } from '../utils/formatters';

interface SummaryCardsProps {
  summary: SWPSummary;
  currency: CurrencyCode;
  years: number;
  displayMode: ValueDisplayMode;
}

export const SummaryCards: React.FC<SummaryCardsProps> = ({
  summary,
  currency,
  years,
  displayMode,
}) => {
  const isReal = displayMode === 'real';

  const finalBalancePrimary = isReal ? summary.finalBalanceReal : summary.finalBalanceNominal;
  const finalBalanceSecondary = isReal ? summary.finalBalanceNominal : summary.finalBalanceReal;

  const totalWithdrawnPrimary = isReal ? summary.totalWithdrawnReal : summary.totalWithdrawnNominal;
  const totalWithdrawnSecondary = isReal
    ? summary.totalWithdrawnNominal
    : summary.totalWithdrawnReal;

  const statusMeta = {
    sustainable: {
      label: `Lasts full ${years} yrs`,
      Icon: CheckCircle2,
      textClass: 'text-emerald-700 dark:text-emerald-400',
    },
    caution: {
      label: `Tight margin (${years} yrs)`,
      Icon: AlertTriangle,
      textClass: 'text-amber-700 dark:text-amber-400',
    },
    depleted: {
      label: summary.depletedMonth
        ? `Depletes in ${formatDurationFromMonths(summary.depletedMonth)}`
        : 'Depleted early',
      Icon: XCircle,
      textClass: 'text-rose-700 dark:text-rose-400',
    },
  }[summary.sustainabilityStatus];

  const StatusIcon = statusMeta.Icon;

  return (
    <section
      aria-label="Key projection metrics"
      className="grid grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4"
    >
      {/* Card 1: Final Corpus */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3.5 sm:p-5 flex flex-col justify-between gap-2 sm:gap-3">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] sm:text-xs font-medium text-slate-500 dark:text-slate-400 leading-snug">
            Final Corpus ({isReal ? "Today's" : 'Nominal'})
          </span>
        </div>
        <div>
          <div className="text-lg sm:text-2xl font-semibold font-mono tabular-nums tracking-tight text-slate-900 dark:text-slate-100">
            {formatCompactCurrency(finalBalancePrimary, currency)}
          </div>
          <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums mt-1 leading-snug">
            {isReal ? 'Nominal: ' : 'Real: '}
            {formatCompactCurrency(finalBalanceSecondary, currency)}
          </p>
        </div>
      </div>

      {/* Card 2: Total Withdrawn */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3.5 sm:p-5 flex flex-col justify-between gap-2 sm:gap-3">
        <div>
          <span className="text-[11px] sm:text-xs font-medium text-slate-500 dark:text-slate-400 leading-snug">
            Total Withdrawn ({isReal ? "Today's" : 'Nominal'})
          </span>
        </div>
        <div>
          <div className="text-lg sm:text-2xl font-semibold font-mono tabular-nums tracking-tight text-slate-900 dark:text-slate-100">
            {formatCompactCurrency(totalWithdrawnPrimary, currency)}
          </div>
          <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums mt-1 leading-snug">
            {isReal ? 'Nominal: ' : 'Real: '}
            {formatCompactCurrency(totalWithdrawnSecondary, currency)}
            <span className="hidden sm:inline">
              {' '}
              · Yr {years}: {formatCurrency(summary.finalMonthlyWithdrawalNominal, currency)}/mo
            </span>
          </p>
        </div>
      </div>

      {/* Card 3: Total Returns Earned */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3.5 sm:p-5 flex flex-col justify-between gap-2 sm:gap-3">
        <div>
          <span className="text-[11px] sm:text-xs font-medium text-slate-500 dark:text-slate-400 leading-snug">
            Total Returns Earned
          </span>
        </div>
        <div>
          <div className="text-lg sm:text-2xl font-semibold font-mono tabular-nums tracking-tight text-teal-700 dark:text-teal-400">
            {formatCompactCurrency(summary.totalReturnsNominal, currency)}
          </div>
          <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums mt-1 leading-snug">
            Real: {summary.realAnnualReturnRate >= 0 ? '+' : ''}
            {summary.realAnnualReturnRate.toFixed(2)}% p.a.
          </p>
        </div>
      </div>

      {/* Card 4: Corpus Longevity */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3.5 sm:p-5 flex flex-col justify-between gap-2 sm:gap-3">
        <div>
          <span className="text-[11px] sm:text-xs font-medium text-slate-500 dark:text-slate-400 leading-snug">
            Plan Sustainability
          </span>
        </div>
        <div>
          <div
            className={`flex items-center gap-1.5 text-sm sm:text-lg font-semibold ${statusMeta.textClass}`}
          >
            <StatusIcon className="w-4 h-4 sm:w-5 sm:h-5 shrink-0" aria-hidden="true" />
            <span className="truncate">{statusMeta.label}</span>
          </div>
          <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums mt-1 leading-snug">
            Safe: {formatCurrency(summary.maxSustainableMonthlyWithdrawal, currency)}/mo
          </p>
        </div>
      </div>
    </section>
  );
};
