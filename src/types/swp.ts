export type CurrencyCode = 'INR' | 'USD' | 'EUR' | 'GBP';

export type WithdrawalTiming = 'end' | 'start';

export type ValueDisplayMode = 'nominal' | 'real';

export interface SWPInputs {
  currency: CurrencyCode;
  corpus: number;
  monthlyWithdrawal: number;
  annualReturnRate: number;
  inflationRate: number;
  years: number;
  adjustWithdrawalForInflation: boolean;
  withdrawalTiming: WithdrawalTiming;
}

export interface MonthlyLedgerRow {
  monthIndex: number; // 1 to years * 12
  year: number; // 1 to years
  monthOfYear: number; // 1 to 12
  openingBalance: number;
  scheduledWithdrawal: number;
  actualWithdrawal: number;
  returnsEarned: number;
  closingBalance: number;
  cumulativeWithdrawn: number;
  cumulativeReturns: number;
  inflationFactor: number;
  realOpeningBalance: number;
  realWithdrawal: number;
  realClosingBalance: number;
  realCumulativeWithdrawn: number;
  isDepleted: boolean;
}

export interface AnnualLedgerRow {
  year: number;
  openingBalance: number;
  monthlyWithdrawalThisYear: number;
  annualWithdrawn: number;
  annualReturns: number;
  closingBalance: number;
  cumulativeWithdrawn: number;
  cumulativeReturns: number;
  inflationFactor: number;
  realOpeningBalance: number;
  realAnnualWithdrawn: number;
  realAnnualReturns: number;
  realMonthlyWithdrawalThisYear: number;
  realClosingBalance: number;
  realCumulativeWithdrawn: number;
  isDepleted: boolean;
  months: MonthlyLedgerRow[];
}

export interface SWPSummary {
  initialCorpus: number;
  finalBalanceNominal: number;
  finalBalanceReal: number;
  totalWithdrawnNominal: number;
  totalWithdrawnReal: number;
  totalReturnsNominal: number;
  realAnnualReturnRate: number; // Fisher equation: (1+r)/(1+i) - 1
  initialAnnualWithdrawalRate: number; // (monthlyWithdrawal * 12) / corpus * 100
  finalMonthlyWithdrawalNominal: number;
  finalMonthlyWithdrawalReal: number;
  depletedMonth: number | null; // null if survives full horizon
  sustainabilityStatus: 'sustainable' | 'caution' | 'depleted';
  maxSustainableMonthlyWithdrawal: number;
  peakBalanceNominal: number;
  peakBalanceYear: number;
}

export interface SWPResult {
  summary: SWPSummary;
  annualRows: AnnualLedgerRow[];
  monthlyRows: MonthlyLedgerRow[];
  comparisonRows: {
    year: number;
    currentBalanceNominal: number;
    currentBalanceReal: number;
    fixedNominalBalance: number;
    fixedRealBalance: number;
    zeroInflationBalance: number;
  }[];
}

export interface SavedScenario {
  id: string;
  name: string;
  createdAt: string;
  inputs: SWPInputs;
  finalBalanceNominal: number;
  finalBalanceReal: number;
  totalWithdrawnNominal: number;
  depletedMonth: number | null;
}
