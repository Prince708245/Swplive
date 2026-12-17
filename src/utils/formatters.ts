import { CurrencyCode } from '../types/swp';

export interface CurrencyConfig {
  code: CurrencyCode;
  symbol: string;
  name: string;
  locale: string;
  defaultCorpus: number;
  maxCorpus: number;
  corpusStep: number;
  defaultWithdrawal: number;
  maxWithdrawal: number;
  withdrawalStep: number;
}

export const CURRENCIES: Record<CurrencyCode, CurrencyConfig> = {
  INR: {
    code: 'INR',
    symbol: '₹',
    name: 'Indian Rupee',
    locale: 'en-IN',
    defaultCorpus: 5000000, // 50 Lakhs
    maxCorpus: 100000000, // 10 Cr
    corpusStep: 100000,
    defaultWithdrawal: 35000,
    maxWithdrawal: 500000,
    withdrawalStep: 1000,
  },
  USD: {
    code: 'USD',
    symbol: '$',
    name: 'US Dollar',
    locale: 'en-US',
    defaultCorpus: 500000,
    maxCorpus: 10000000,
    corpusStep: 10000,
    defaultWithdrawal: 2500,
    maxWithdrawal: 50000,
    withdrawalStep: 100,
  },
  EUR: {
    code: 'EUR',
    symbol: '€',
    name: 'Euro',
    locale: 'en-IE',
    defaultCorpus: 500000,
    maxCorpus: 10000000,
    corpusStep: 10000,
    defaultWithdrawal: 2500,
    maxWithdrawal: 50000,
    withdrawalStep: 100,
  },
  GBP: {
    code: 'GBP',
    symbol: '£',
    name: 'British Pound',
    locale: 'en-GB',
    defaultCorpus: 400000,
    maxCorpus: 10000000,
    corpusStep: 10000,
    defaultWithdrawal: 2000,
    maxWithdrawal: 50000,
    withdrawalStep: 100,
  },
};

export function formatCurrency(amount: number, currency: CurrencyCode, decimals = 0): string {
  const cfg = CURRENCIES[currency];
  const safeValue = Number.isFinite(amount) ? amount : 0;
  return new Intl.NumberFormat(cfg.locale, {
    style: 'currency',
    currency: cfg.code,
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(safeValue);
}

export function formatCompactCurrency(amount: number, currency: CurrencyCode): string {
  const cfg = CURRENCIES[currency];
  const safe = Number.isFinite(amount) ? amount : 0;
  const abs = Math.abs(safe);
  const sign = safe < 0 ? '-' : '';

  if (currency === 'INR') {
    if (abs >= 1e7) {
      return `${sign}${cfg.symbol}${(abs / 1e7).toFixed(abs >= 1e8 ? 1 : 2)} Cr`;
    }
    if (abs >= 1e5) {
      return `${sign}${cfg.symbol}${(abs / 1e5).toFixed(abs >= 1e6 ? 1 : 2)} L`;
    }
    if (abs >= 1e3) {
      return `${sign}${cfg.symbol}${(abs / 1e3).toFixed(1)}K`;
    }
    return `${sign}${cfg.symbol}${Math.round(abs)}`;
  }

  if (abs >= 1e9) {
    return `${sign}${cfg.symbol}${(abs / 1e9).toFixed(2)}B`;
  }
  if (abs >= 1e6) {
    return `${sign}${cfg.symbol}${(abs / 1e6).toFixed(abs >= 1e7 ? 1 : 2)}M`;
  }
  if (abs >= 1e3) {
    return `${sign}${cfg.symbol}${(abs / 1e3).toFixed(abs >= 1e4 ? 0 : 1)}K`;
  }
  return `${sign}${cfg.symbol}${Math.round(abs)}`;
}

export function formatDurationFromMonths(months: number): string {
  const yrs = Math.floor(months / 12);
  const rem = months % 12;
  if (yrs === 0) return `${rem} mo${rem === 1 ? '' : 's'}`;
  if (rem === 0) return `${yrs} yr${yrs === 1 ? '' : 's'}`;
  return `${yrs} yr${yrs === 1 ? '' : 's'} ${rem} mo${rem === 1 ? '' : 's'}`;
}
