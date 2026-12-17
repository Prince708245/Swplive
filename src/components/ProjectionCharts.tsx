import React, { useEffect, useMemo, useRef, useState } from 'react';
import { CurrencyCode, SWPInputs, SWPResult, ValueDisplayMode } from '../types/swp';
import { formatCompactCurrency, formatCurrency } from '../utils/formatters';

interface ProjectionChartsProps {
  inputs: SWPInputs;
  result: SWPResult;
  displayMode: ValueDisplayMode;
}

type ChartTab = 'trajectory' | 'purchasing_power' | 'comparison';

function buildSmoothPath(points: { x: number; y: number }[]): string {
  if (points.length === 0) return '';
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;
  let d = `M ${points[0].x.toFixed(2)} ${points[0].y.toFixed(2)}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i];
    const p1 = points[i + 1];
    const cx = (p0.x + p1.x) / 2;
    d += ` C ${cx.toFixed(2)} ${p0.y.toFixed(2)}, ${cx.toFixed(2)} ${p1.y.toFixed(2)}, ${p1.x.toFixed(2)} ${p1.y.toFixed(2)}`;
  }
  return d;
}

function buildAreaPath(points: { x: number; y: number }[], baselineY: number): string {
  if (points.length === 0) return '';
  const line = buildSmoothPath(points);
  const last = points[points.length - 1];
  const first = points[0];
  return `${line} L ${last.x.toFixed(2)} ${baselineY.toFixed(2)} L ${first.x.toFixed(2)} ${baselineY.toFixed(2)} Z`;
}

export const ProjectionCharts: React.FC<ProjectionChartsProps> = ({
  inputs,
  result,
  displayMode,
}) => {
  const [activeTab, setActiveTab] = useState<ChartTab>('trajectory');
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [containerWidth, setContainerWidth] = useState<number>(820);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const updateWidth = () => {
      const w = el.clientWidth;
      if (w > 0) setContainerWidth(w);
    };
    updateWidth();
    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver((entries) => {
        for (const entry of entries) {
          if (entry.contentRect.width > 0) {
            setContainerWidth(entry.contentRect.width);
          }
        }
      });
      ro.observe(el);
      return () => ro.disconnect();
    }
    window.addEventListener('resize', updateWidth);
    return () => window.removeEventListener('resize', updateWidth);
  }, []);

  const isCompact = containerWidth < 540;
  const CHART_WIDTH = Math.max(280, Math.round(containerWidth));
  const CHART_HEIGHT = isCompact ? 235 : 330;
  const PAD = isCompact
    ? { top: 18, right: 14, bottom: 32, left: 56 }
    : { top: 24, right: 24, bottom: 38, left: 76 };
  const PLOT_W = Math.max(120, CHART_WIDTH - PAD.left - PAD.right);
  const PLOT_H = Math.max(100, CHART_HEIGHT - PAD.top - PAD.bottom);

  const currency: CurrencyCode = inputs.currency;

  const trajectoryPoints = useMemo(() => {
    const startPoint = {
      year: 0,
      corpusNominal: inputs.corpus,
      corpusReal: inputs.corpus,
      withdrawnNominal: 0,
      withdrawnReal: 0,
      monthlyPayoutNominal: inputs.monthlyWithdrawal,
      monthlyPayoutReal: inputs.monthlyWithdrawal,
    };
    const rest = result.annualRows.map((row) => ({
      year: row.year,
      corpusNominal: row.closingBalance,
      corpusReal: row.realClosingBalance,
      withdrawnNominal: row.cumulativeWithdrawn,
      withdrawnReal: row.realCumulativeWithdrawn,
      monthlyPayoutNominal: row.monthlyWithdrawalThisYear,
      monthlyPayoutReal: row.realMonthlyWithdrawalThisYear,
    }));
    return [startPoint, ...rest];
  }, [inputs.corpus, inputs.monthlyWithdrawal, result.annualRows]);

  const comparisonPoints = useMemo(() => {
    const start = {
      year: 0,
      currentBalance: inputs.corpus,
      fixedBalance: inputs.corpus,
      zeroInflationBalance: inputs.corpus,
    };
    const rest = result.comparisonRows.map((c) => ({
      year: c.year,
      currentBalance: displayMode === 'real' ? c.currentBalanceReal : c.currentBalanceNominal,
      fixedBalance: displayMode === 'real' ? c.fixedRealBalance : c.fixedNominalBalance,
      zeroInflationBalance: c.zeroInflationBalance,
    }));
    return [start, ...rest];
  }, [displayMode, inputs.corpus, result.comparisonRows]);

  const maxY = useMemo(() => {
    let peak = 1;
    if (activeTab === 'trajectory') {
      for (const p of trajectoryPoints) {
        peak = Math.max(
          peak,
          p.corpusNominal,
          p.corpusReal,
          displayMode === 'real' ? p.withdrawnReal : p.withdrawnNominal
        );
      }
    } else if (activeTab === 'purchasing_power') {
      for (const row of result.annualRows) {
        peak = Math.max(
          peak,
          row.monthlyWithdrawalThisYear,
          row.realMonthlyWithdrawalThisYear
        );
      }
    } else {
      for (const c of comparisonPoints) {
        peak = Math.max(
          peak,
          c.currentBalance,
          c.fixedBalance,
          c.zeroInflationBalance
        );
      }
    }
    return peak * 1.1;
  }, [activeTab, comparisonPoints, displayMode, result.annualRows, trajectoryPoints]);

  const dataCount =
    activeTab === 'purchasing_power' ? result.annualRows.length : trajectoryPoints.length;

  const getX = (index: number, count: number) => {
    if (count <= 1) return PAD.left + PLOT_W / 2;
    return PAD.left + (index / (count - 1)) * PLOT_W;
  };

  const getY = (val: number) => {
    const clamped = Math.max(0, Number.isFinite(val) ? val : 0);
    return PAD.top + PLOT_H - (clamped / maxY) * PLOT_H;
  };

  const yTicks = useMemo(() => {
    const steps = 4;
    return Array.from({ length: steps + 1 }, (_, i) => {
      const value = (maxY / steps) * i;
      return { value, y: getY(value) };
    });
  }, [maxY, PAD.top, PLOT_H]);

  const xTickIndices = useMemo(() => {
    const count = dataCount;
    const maxLabels = isCompact ? 4 : 6;
    if (count <= maxLabels + 1) return Array.from({ length: count }, (_, i) => i);
    const step = Math.ceil((count - 1) / maxLabels);
    const indices: number[] = [];
    for (let i = 0; i < count; i += step) indices.push(i);
    if (indices[indices.length - 1] !== count - 1) indices.push(count - 1);
    return indices;
  }, [dataCount, isCompact]);

  const activeIdx =
    hoveredIdx !== null && hoveredIdx >= 0 && hoveredIdx < dataCount ? hoveredIdx : null;

  const handleSvgPointer = (e: React.PointerEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width <= 0) return;
    const relX = ((e.clientX - rect.left) / rect.width) * CHART_WIDTH;
    const norm = (relX - PAD.left) / PLOT_W;
    if (norm < -0.04 || norm > 1.04) {
      setHoveredIdx(null);
      return;
    }
    const clampedNorm = Math.max(0, Math.min(1, norm));
    const idx = Math.round(clampedNorm * Math.max(0, dataCount - 1));
    setHoveredIdx(idx);
  };

  const trajNominalPts = trajectoryPoints.map((p, i) => ({
    x: getX(i, trajectoryPoints.length),
    y: getY(p.corpusNominal),
  }));
  const trajRealPts = trajectoryPoints.map((p, i) => ({
    x: getX(i, trajectoryPoints.length),
    y: getY(p.corpusReal),
  }));
  const trajWithdrawnPts = trajectoryPoints.map((p, i) => ({
    x: getX(i, trajectoryPoints.length),
    y: getY(displayMode === 'real' ? p.withdrawnReal : p.withdrawnNominal),
  }));

  const ppNominalPts = result.annualRows.map((r, i) => ({
    x: getX(i, result.annualRows.length),
    y: getY(r.monthlyWithdrawalThisYear),
  }));
  const ppRealPts = result.annualRows.map((r, i) => ({
    x: getX(i, result.annualRows.length),
    y: getY(r.realMonthlyWithdrawalThisYear),
  }));

  const cmpCurrentPts = comparisonPoints.map((c, i) => ({
    x: getX(i, comparisonPoints.length),
    y: getY(c.currentBalance),
  }));
  const cmpFixedPts = comparisonPoints.map((c, i) => ({
    x: getX(i, comparisonPoints.length),
    y: getY(c.fixedBalance),
  }));
  const cmpZeroInfPts = comparisonPoints.map((c, i) => ({
    x: getX(i, comparisonPoints.length),
    y: getY(c.zeroInflationBalance),
  }));

  const baselineY = PAD.top + PLOT_H;

  return (
    <section
      id="projections"
      aria-label="Interactive projection charts"
      className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 sm:p-6 space-y-4 sm:space-y-5"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
        <div>
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Wealth & Purchasing Power Projections
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Tap or hover across the chart to inspect year-by-year balances
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Chart views"
          className="grid grid-cols-3 sm:inline-flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg w-full sm:w-auto"
        >
          {(
            [
              { id: 'trajectory', label: 'Trajectory', fullLabel: 'Corpus Trajectory' },
              { id: 'purchasing_power', label: 'Payouts', fullLabel: 'Monthly Payout' },
              { id: 'comparison', label: 'Inflation', fullLabel: 'Inflation Impact' },
            ] as { id: ChartTab; label: string; fullLabel: string }[]
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={activeTab === tab.id}
              onClick={() => {
                setActiveTab(tab.id);
                setHoveredIdx(null);
              }}
              className={`px-2 sm:px-3 py-2 sm:py-1.5 text-[11px] sm:text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap truncate ${
                activeTab === tab.id
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              <span className="sm:hidden">{tab.label}</span>
              <span className="hidden sm:inline">{tab.fullLabel}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Legend & Live Hover Readout Strip */}
      <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center justify-between gap-2.5 sm:gap-4 border-y border-slate-100 dark:border-slate-800 py-3 text-xs">
        {activeTab === 'trajectory' && (
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
            <span className="inline-flex items-center gap-1.5 text-slate-700 dark:text-slate-300">
              <span className="w-3 h-0.5 bg-teal-600 dark:bg-teal-400 inline-block" />
              Nominal Corpus
            </span>
            <span className="inline-flex items-center gap-1.5 text-slate-700 dark:text-slate-300">
              <span className="w-3 h-0.5 border-t-2 border-dashed border-indigo-500 dark:border-indigo-400 inline-block" />
              Real Corpus
            </span>
            <span className="inline-flex items-center gap-1.5 text-slate-700 dark:text-slate-300">
              <span className="w-3 h-0.5 bg-amber-600 dark:bg-amber-400 inline-block" />
              Withdrawn ({displayMode === 'real' ? 'Real' : 'Nominal'})
            </span>
          </div>
        )}

        {activeTab === 'purchasing_power' && (
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
            <span className="inline-flex items-center gap-1.5 text-slate-700 dark:text-slate-300">
              <span className="w-3 h-0.5 bg-teal-600 dark:bg-teal-400 inline-block" />
              Monthly Payout (Nominal)
            </span>
            <span className="inline-flex items-center gap-1.5 text-slate-700 dark:text-slate-300">
              <span className="w-3 h-0.5 border-t-2 border-dashed border-amber-600 dark:border-amber-400 inline-block" />
              Purchasing Power
            </span>
          </div>
        )}

        {activeTab === 'comparison' && (
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
            <span className="inline-flex items-center gap-1.5 text-slate-700 dark:text-slate-300">
              <span className="w-3 h-0.5 bg-teal-600 dark:bg-teal-400 inline-block" />
              {inputs.adjustWithdrawalForInflation ? 'Inflation-Adjusted' : 'Fixed Draw'} (
              {displayMode === 'real' ? 'Real' : 'Nominal'})
            </span>
            <span className="inline-flex items-center gap-1.5 text-slate-700 dark:text-slate-300">
              <span className="w-3 h-0.5 border-t-2 border-dashed border-slate-500 dark:border-slate-400 inline-block" />
              Fixed ({displayMode === 'real' ? 'Real' : 'Nominal'})
            </span>
            <span className="inline-flex items-center gap-1.5 text-slate-700 dark:text-slate-300">
              <span className="w-3 h-0.5 bg-indigo-500 dark:bg-indigo-400 inline-block" />
              0% Inflation
            </span>
          </div>
        )}

        <div className="font-mono tabular-nums text-[11px] sm:text-xs text-slate-600 dark:text-slate-300">
          {activeIdx !== null ? (
            activeTab === 'trajectory' ? (
              <span>
                Yr {trajectoryPoints[activeIdx].year} ·{' '}
                <strong className="text-slate-900 dark:text-slate-100">
                  {formatCompactCurrency(trajectoryPoints[activeIdx].corpusNominal, currency)}
                </strong>{' '}
                (Real: {formatCompactCurrency(trajectoryPoints[activeIdx].corpusReal, currency)})
              </span>
            ) : activeTab === 'purchasing_power' ? (
              <span>
                Yr {result.annualRows[activeIdx].year} ·{' '}
                <strong className="text-slate-900 dark:text-slate-100">
                  {formatCurrency(result.annualRows[activeIdx].monthlyWithdrawalThisYear, currency)}
                  /mo
                </strong>{' '}
                (Real:{' '}
                {formatCurrency(
                  result.annualRows[activeIdx].realMonthlyWithdrawalThisYear,
                  currency
                )}
                )
              </span>
            ) : (
              <span>
                Yr {comparisonPoints[activeIdx].year} · Active:{' '}
                <strong className="text-slate-900 dark:text-slate-100">
                  {formatCompactCurrency(comparisonPoints[activeIdx].currentBalance, currency)}
                </strong>{' '}
                vs Fixed:{' '}
                {formatCompactCurrency(comparisonPoints[activeIdx].fixedBalance, currency)}
              </span>
            )
          ) : (
            <span className="text-slate-400 dark:text-slate-500">
              Tap or hover chart for year details
            </span>
          )}
        </div>
      </div>

      {/* Responsive SVG Canvas */}
      <div ref={containerRef} className="relative w-full">
        <svg
          viewBox={`0 0 ${CHART_WIDTH} ${CHART_HEIGHT}`}
          className="w-full h-auto select-none overflow-hidden touch-pan-y"
          role="img"
          aria-label="SWP projection chart"
          onPointerMove={handleSvgPointer}
          onPointerDown={handleSvgPointer}
          onPointerLeave={() => setHoveredIdx(null)}
        >
          <defs>
            <linearGradient id="tealAreaGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#0f766e" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#0f766e" stopOpacity="0.01" />
            </linearGradient>
          </defs>

          {/* Horizontal Gridlines & Y-Axis Labels */}
          {yTicks.map((tick, idx) => (
            <g key={idx}>
              <line
                x1={PAD.left}
                y1={tick.y}
                x2={CHART_WIDTH - PAD.right}
                y2={tick.y}
                className="stroke-slate-100 dark:stroke-slate-800"
                strokeWidth={1}
              />
              <text
                x={PAD.left - 8}
                y={tick.y + 4}
                textAnchor="end"
                className="fill-slate-400 dark:fill-slate-500 text-[10px] sm:text-[11px] font-mono tabular-nums"
              >
                {formatCompactCurrency(tick.value, currency)}
              </text>
            </g>
          ))}

          {/* X-Axis Labels */}
          {xTickIndices.map((idx) => {
            const labelYear =
              activeTab === 'purchasing_power'
                ? result.annualRows[idx]?.year ?? idx + 1
                : trajectoryPoints[idx]?.year ?? idx;
            const x = getX(idx, dataCount);
            return (
              <text
                key={idx}
                x={x}
                y={CHART_HEIGHT - 8}
                textAnchor="middle"
                className="fill-slate-400 dark:fill-slate-500 text-[10px] sm:text-[11px] font-mono tabular-nums"
              >
                Yr {labelYear}
              </text>
            );
          })}

          {/* Tab 1: Trajectory */}
          {activeTab === 'trajectory' && (
            <>
              <path d={buildAreaPath(trajNominalPts, baselineY)} fill="url(#tealAreaGrad)" />
              <path
                d={buildSmoothPath(trajWithdrawnPts)}
                fill="none"
                stroke="#d97706"
                strokeWidth={2}
                strokeLinecap="round"
              />
              <path
                d={buildSmoothPath(trajRealPts)}
                fill="none"
                stroke="#6366f1"
                strokeWidth={2}
                strokeDasharray="5 4"
                strokeLinecap="round"
              />
              <path
                d={buildSmoothPath(trajNominalPts)}
                fill="none"
                stroke="#0f766e"
                strokeWidth={2.5}
                strokeLinecap="round"
              />
            </>
          )}

          {/* Tab 2: Monthly Payout & Purchasing Power */}
          {activeTab === 'purchasing_power' && (
            <>
              <path d={buildAreaPath(ppNominalPts, baselineY)} fill="url(#tealAreaGrad)" />
              <path
                d={buildSmoothPath(ppNominalPts)}
                fill="none"
                stroke="#0f766e"
                strokeWidth={2.5}
                strokeLinecap="round"
              />
              <path
                d={buildSmoothPath(ppRealPts)}
                fill="none"
                stroke="#d97706"
                strokeWidth={2.25}
                strokeDasharray="5 4"
                strokeLinecap="round"
              />
              {ppNominalPts.length === 1 && (
                <>
                  <circle cx={ppNominalPts[0].x} cy={ppNominalPts[0].y} r={5} className="fill-teal-700" />
                  <circle cx={ppRealPts[0].x} cy={ppRealPts[0].y} r={4.5} className="fill-amber-600" />
                </>
              )}
            </>
          )}

          {/* Tab 3: Comparison */}
          {activeTab === 'comparison' && (
            <>
              <path d={buildAreaPath(cmpCurrentPts, baselineY)} fill="url(#tealAreaGrad)" />
              <path
                d={buildSmoothPath(cmpZeroInfPts)}
                fill="none"
                stroke="#6366f1"
                strokeWidth={2}
                strokeLinecap="round"
              />
              <path
                d={buildSmoothPath(cmpFixedPts)}
                fill="none"
                stroke="#64748b"
                strokeWidth={2}
                strokeDasharray="5 4"
                strokeLinecap="round"
              />
              <path
                d={buildSmoothPath(cmpCurrentPts)}
                fill="none"
                stroke="#0f766e"
                strokeWidth={2.5}
                strokeLinecap="round"
              />
            </>
          )}

          {/* Hover Vertical Crosshair & Markers */}
          {activeIdx !== null && (
            <g>
              <line
                x1={getX(activeIdx, dataCount)}
                y1={PAD.top}
                x2={getX(activeIdx, dataCount)}
                y2={baselineY}
                className="stroke-slate-300 dark:stroke-slate-600"
                strokeWidth={1}
                strokeDasharray="3 3"
              />

              {activeTab === 'trajectory' && (
                <>
                  <circle
                    cx={trajNominalPts[activeIdx].x}
                    cy={trajNominalPts[activeIdx].y}
                    r={4.5}
                    className="fill-teal-700 stroke-white dark:stroke-slate-900"
                    strokeWidth={2}
                  />
                  <circle
                    cx={trajRealPts[activeIdx].x}
                    cy={trajRealPts[activeIdx].y}
                    r={4}
                    className="fill-indigo-500 stroke-white dark:stroke-slate-900"
                    strokeWidth={2}
                  />
                  <circle
                    cx={trajWithdrawnPts[activeIdx].x}
                    cy={trajWithdrawnPts[activeIdx].y}
                    r={4}
                    className="fill-amber-600 stroke-white dark:stroke-slate-900"
                    strokeWidth={2}
                  />
                </>
              )}

              {activeTab === 'purchasing_power' && (
                <>
                  <circle
                    cx={ppNominalPts[activeIdx].x}
                    cy={ppNominalPts[activeIdx].y}
                    r={4.5}
                    className="fill-teal-700 stroke-white dark:stroke-slate-900"
                    strokeWidth={2}
                  />
                  <circle
                    cx={ppRealPts[activeIdx].x}
                    cy={ppRealPts[activeIdx].y}
                    r={4}
                    className="fill-amber-600 stroke-white dark:stroke-slate-900"
                    strokeWidth={2}
                  />
                </>
              )}

              {activeTab === 'comparison' && (
                <>
                  <circle
                    cx={cmpZeroInfPts[activeIdx].x}
                    cy={cmpZeroInfPts[activeIdx].y}
                    r={4}
                    className="fill-indigo-500 stroke-white dark:stroke-slate-900"
                    strokeWidth={2}
                  />
                  <circle
                    cx={cmpFixedPts[activeIdx].x}
                    cy={cmpFixedPts[activeIdx].y}
                    r={4}
                    className="fill-slate-500 stroke-white dark:stroke-slate-900"
                    strokeWidth={2}
                  />
                  <circle
                    cx={cmpCurrentPts[activeIdx].x}
                    cy={cmpCurrentPts[activeIdx].y}
                    r={4.5}
                    className="fill-teal-700 stroke-white dark:stroke-slate-900"
                    strokeWidth={2}
                  />
                </>
              )}
            </g>
          )}
        </svg>
      </div>
    </section>
  );
};
