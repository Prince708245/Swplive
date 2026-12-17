import {
  AnnualLedgerRow,
  MonthlyLedgerRow,
  SWPInputs,
  SWPResult,
} from '../types/swp';

interface SimulationPass {
  annualRows: AnnualLedgerRow[];
  monthlyRows: MonthlyLedgerRow[];
  depletedMonth: number | null;
  finalBalanceNominal: number;
  finalBalanceReal: number;
  totalWithdrawnNominal: number;
  totalWithdrawnReal: number;
  totalReturnsNominal: number;
  peakBalanceNominal: number;
  peakBalanceYear: number;
}

function safeFinite(val: number, fallback = 0): number {
  return Number.isFinite(val) ? val : fallback;
}

function runSimulation(inputs: SWPInputs): SimulationPass {
  const corpus = Math.max(0, safeFinite(inputs.corpus, 0));
  const baseWithdrawal = Math.max(0, safeFinite(inputs.monthlyWithdrawal, 0));
  const annualReturn = Math.max(-99, safeFinite(inputs.annualReturnRate, 0)) / 100;
  const annualInflation = Math.max(-50, safeFinite(inputs.inflationRate, 0)) / 100;
  const years = Math.max(1, Math.min(60, Math.round(safeFinite(inputs.years, 1))));

  const monthlyReturn = Math.pow(1 + annualReturn, 1 / 12) - 1;
  const totalMonths = years * 12;

  const monthlyRows: MonthlyLedgerRow[] = [];
  const annualRows: AnnualLedgerRow[] = [];

  let balance = corpus;
  let cumulativeWithdrawn = 0;
  let realCumulativeWithdrawn = 0;
  let cumulativeReturns = 0;
  let depletedMonth: number | null = null;
  let peakBalanceNominal = corpus;
  let peakBalanceYear = 0;

  for (let year = 1; year <= years; year++) {
    const yearStartBalance = balance;
    const annualStepFactor = inputs.adjustWithdrawalForInflation
      ? Math.pow(1 + annualInflation, year - 1)
      : 1;
    const scheduledMonthlyThisYear = baseWithdrawal * annualStepFactor;

    let annualWithdrawn = 0;
    let realAnnualWithdrawn = 0;
    let annualReturns = 0;
    let realAnnualReturns = 0;
    const monthsInYear: MonthlyLedgerRow[] = [];

    for (let monthOfYear = 1; monthOfYear <= 12; monthOfYear++) {
      const monthIndex = (year - 1) * 12 + monthOfYear;
      const startInflationFactor = Math.pow(1 + annualInflation, (monthIndex - 1) / 12);
      const inflationFactor = Math.pow(1 + annualInflation, monthIndex / 12);
      const openingBalance = balance;

      let actualWithdrawal = 0;
      let returnsEarned = 0;
      let closingBalance = 0;
      let isDepleted = false;

      if (openingBalance <= 0.01) {
        actualWithdrawal = 0;
        returnsEarned = 0;
        closingBalance = 0;
        isDepleted = true;
        if (depletedMonth === null && scheduledMonthlyThisYear > 0) {
          depletedMonth = monthIndex;
        }
      } else if (inputs.withdrawalTiming === 'start') {
        if (openingBalance < scheduledMonthlyThisYear) {
          actualWithdrawal = openingBalance;
          returnsEarned = 0;
          closingBalance = 0;
          isDepleted = true;
          if (depletedMonth === null) depletedMonth = monthIndex;
        } else {
          actualWithdrawal = scheduledMonthlyThisYear;
          const postWithdrawal = openingBalance - actualWithdrawal;
          returnsEarned = postWithdrawal * monthlyReturn;
          closingBalance = Math.max(0, postWithdrawal + returnsEarned);
          if (closingBalance <= 0.01 && scheduledMonthlyThisYear > 0) {
            closingBalance = 0;
            isDepleted = true;
            if (depletedMonth === null) depletedMonth = monthIndex;
          }
        }
      } else {
        // End of month withdrawal (standard mutual fund SWP)
        returnsEarned = openingBalance * monthlyReturn;
        const available = openingBalance + returnsEarned;
        if (available <= scheduledMonthlyThisYear + 0.01 && scheduledMonthlyThisYear > 0) {
          actualWithdrawal = Math.max(0, Math.min(available, scheduledMonthlyThisYear));
          closingBalance = 0;
          isDepleted = true;
          if (depletedMonth === null) {
            depletedMonth = monthIndex;
          }
        } else {
          actualWithdrawal = scheduledMonthlyThisYear;
          closingBalance = Math.max(0, available - actualWithdrawal);
        }
      }

      balance = closingBalance;
      cumulativeWithdrawn += actualWithdrawal;
      cumulativeReturns += returnsEarned;
      annualWithdrawn += actualWithdrawal;
      annualReturns += returnsEarned;

      const realOpeningBalance = openingBalance / startInflationFactor;
      const realWithdrawal = actualWithdrawal / inflationFactor;
      const realReturns = returnsEarned / inflationFactor;
      realAnnualWithdrawn += realWithdrawal;
      realAnnualReturns += realReturns;
      realCumulativeWithdrawn += realWithdrawal;
      const realClosingBalance = closingBalance / inflationFactor;

      if (closingBalance > peakBalanceNominal) {
        peakBalanceNominal = closingBalance;
        peakBalanceYear = year;
      }

      const row: MonthlyLedgerRow = {
        monthIndex,
        year,
        monthOfYear,
        openingBalance,
        scheduledWithdrawal: scheduledMonthlyThisYear,
        actualWithdrawal,
        returnsEarned,
        closingBalance,
        cumulativeWithdrawn,
        cumulativeReturns,
        inflationFactor,
        realOpeningBalance,
        realWithdrawal,
        realClosingBalance,
        realCumulativeWithdrawn,
        isDepleted,
      };

      monthsInYear.push(row);
      monthlyRows.push(row);
    }

    const startOfYearInflationFactor = Math.pow(1 + annualInflation, year - 1);
    const endOfYearInflationFactor = Math.pow(1 + annualInflation, year);
    const lastMonth = monthsInYear[monthsInYear.length - 1];

    annualRows.push({
      year,
      openingBalance: yearStartBalance,
      monthlyWithdrawalThisYear: scheduledMonthlyThisYear,
      annualWithdrawn,
      annualReturns,
      closingBalance: lastMonth.closingBalance,
      cumulativeWithdrawn: lastMonth.cumulativeWithdrawn,
      cumulativeReturns: lastMonth.cumulativeReturns,
      inflationFactor: endOfYearInflationFactor,
      realOpeningBalance: yearStartBalance / startOfYearInflationFactor,
      realAnnualWithdrawn,
      realAnnualReturns,
      realMonthlyWithdrawalThisYear: scheduledMonthlyThisYear / endOfYearInflationFactor,
      realClosingBalance: lastMonth.realClosingBalance,
      realCumulativeWithdrawn: lastMonth.realCumulativeWithdrawn,
      isDepleted: lastMonth.isDepleted,
      months: monthsInYear,
    });
  }

  const finalMonth = monthlyRows[totalMonths - 1];

  return {
    annualRows,
    monthlyRows,
    depletedMonth,
    finalBalanceNominal: finalMonth ? finalMonth.closingBalance : corpus,
    finalBalanceReal: finalMonth ? finalMonth.realClosingBalance : corpus,
    totalWithdrawnNominal: cumulativeWithdrawn,
    totalWithdrawnReal: realCumulativeWithdrawn,
    totalReturnsNominal: cumulativeReturns,
    peakBalanceNominal,
    peakBalanceYear,
  };
}

function findMaxSustainableWithdrawal(inputs: SWPInputs): number {
  const corpus = Math.max(0, safeFinite(inputs.corpus, 0));
  if (corpus <= 0) return 0;

  let low = 0;
  let high = corpus * 1.25;
  for (let i = 0; i < 44; i++) {
    const mid = (low + high) / 2;
    const pass = runSimulation({
      ...inputs,
      monthlyWithdrawal: mid,
    });
    if (pass.depletedMonth === null && pass.finalBalanceNominal >= 0) {
      low = mid;
    } else {
      high = mid;
    }
  }
  return Math.floor(low);
}

export function calculateSWP(inputs: SWPInputs): SWPResult {
  const primary = runSimulation(inputs);
  const fixedNominalPass = runSimulation({
    ...inputs,
    adjustWithdrawalForInflation: false,
  });
  const zeroInflationPass = runSimulation({
    ...inputs,
    inflationRate: 0,
    adjustWithdrawalForInflation: false,
  });

  const safeCorpus = Math.max(0, safeFinite(inputs.corpus, 0));
  const safeMonthlyWithdrawal = Math.max(0, safeFinite(inputs.monthlyWithdrawal, 0));
  const safeReturn = Math.max(-99, safeFinite(inputs.annualReturnRate, 0));
  const safeInflation = Math.max(-50, safeFinite(inputs.inflationRate, 0));

  const maxSustainableMonthlyWithdrawal = findMaxSustainableWithdrawal(inputs);
  const realAnnualReturnRate =
    ((1 + safeReturn / 100) / (1 + safeInflation / 100) - 1) * 100;
  const initialAnnualWithdrawalRate =
    safeCorpus > 0 ? ((safeMonthlyWithdrawal * 12) / safeCorpus) * 100 : 0;

  let sustainabilityStatus: 'sustainable' | 'caution' | 'depleted' = 'sustainable';
  if (primary.depletedMonth !== null) {
    sustainabilityStatus = 'depleted';
  } else if (
    safeCorpus > 0 &&
    (primary.finalBalanceReal < safeCorpus * 0.35 ||
      safeMonthlyWithdrawal > maxSustainableMonthlyWithdrawal * 0.9)
  ) {
    sustainabilityStatus = 'caution';
  }

  const lastAnnual = primary.annualRows[primary.annualRows.length - 1];
  const finalMonthlyWithdrawalNominal = lastAnnual
    ? lastAnnual.monthlyWithdrawalThisYear
    : safeMonthlyWithdrawal;
  const finalMonthlyWithdrawalReal = lastAnnual
    ? lastAnnual.realMonthlyWithdrawalThisYear
    : safeMonthlyWithdrawal;

  const comparisonRows = primary.annualRows.map((row, idx) => ({
    year: row.year,
    currentBalanceNominal: row.closingBalance,
    currentBalanceReal: row.realClosingBalance,
    fixedNominalBalance: fixedNominalPass.annualRows[idx]?.closingBalance ?? 0,
    fixedRealBalance: fixedNominalPass.annualRows[idx]?.realClosingBalance ?? 0,
    zeroInflationBalance: zeroInflationPass.annualRows[idx]?.closingBalance ?? 0,
  }));

  return {
    summary: {
      initialCorpus: safeCorpus,
      finalBalanceNominal: primary.finalBalanceNominal,
      finalBalanceReal: primary.finalBalanceReal,
      totalWithdrawnNominal: primary.totalWithdrawnNominal,
      totalWithdrawnReal: primary.totalWithdrawnReal,
      totalReturnsNominal: primary.totalReturnsNominal,
      realAnnualReturnRate,
      initialAnnualWithdrawalRate,
      finalMonthlyWithdrawalNominal,
      finalMonthlyWithdrawalReal,
      depletedMonth: primary.depletedMonth,
      sustainabilityStatus,
      maxSustainableMonthlyWithdrawal,
      peakBalanceNominal: primary.peakBalanceNominal,
      peakBalanceYear: primary.peakBalanceYear,
    },
    annualRows: primary.annualRows,
    monthlyRows: primary.monthlyRows,
    comparisonRows,
  };
}
