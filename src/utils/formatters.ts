import { CurrencyCode } from '../types/business';

const CURRENCY_CONFIG: Record<
  CurrencyCode,
  { symbol: string; locale: string }
> = {
  INR: { symbol: '₹', locale: 'en-IN' },
  USD: { symbol: '$', locale: 'en-US' },
  GBP: { symbol: '£', locale: 'en-GB' },
  EUR: { symbol: '€', locale: 'en-IE' },
  AED: { symbol: 'AED ', locale: 'en-AE' },
};

export function getCurrencySymbol(currency: CurrencyCode = 'INR'): string {
  return CURRENCY_CONFIG[currency]?.symbol ?? '₹';
}

export function formatCurrency(
  value: number | null | undefined,
  currency: CurrencyCode = 'INR',
  fallback = 'Unavailable'
): string {
  if (value === null || value === undefined || Number.isNaN(value)) {
    return fallback;
  }
  const cfg = CURRENCY_CONFIG[currency] ?? CURRENCY_CONFIG.INR;
  const isNegative = value < 0;
  const absVal = Math.abs(Math.round(value));
  const formatted = new Intl.NumberFormat(cfg.locale).format(absVal);
  return `${isNegative ? '-' : ''}${cfg.symbol}${formatted}`;
}

export function formatINR(value: number | null | undefined, fallback = 'Unavailable'): string {
  return formatCurrency(value, 'INR', fallback);
}

export function formatCurrencyCompact(
  value: number | null | undefined,
  currency: CurrencyCode = 'INR'
): string {
  if (value === null || value === undefined || Number.isNaN(value)) {
    return 'N/A';
  }
  const cfg = CURRENCY_CONFIG[currency] ?? CURRENCY_CONFIG.INR;
  const abs = Math.abs(value);
  const sign = value < 0 ? '-' : '';
  if (currency === 'INR') {
    if (abs >= 10000000) return `${sign}₹${(abs / 10000000).toFixed(2)} Cr`;
    if (abs >= 100000) return `${sign}₹${(abs / 100000).toFixed(2)} L`;
    if (abs >= 1000) return `${sign}₹${(abs / 1000).toFixed(1)}k`;
    return `${sign}₹${Math.round(abs)}`;
  }
  if (abs >= 1000000) return `${sign}${cfg.symbol}${(abs / 1000000).toFixed(2)}M`;
  if (abs >= 1000) return `${sign}${cfg.symbol}${(abs / 1000).toFixed(1)}k`;
  return `${sign}${cfg.symbol}${Math.round(abs)}`;
}

export function formatINRCompact(value: number | null | undefined): string {
  return formatCurrencyCompact(value, 'INR');
}

export function formatPercent(
  value: number | null | undefined,
  decimals = 1,
  fallback = 'Unavailable'
): string {
  if (value === null || value === undefined || Number.isNaN(value)) {
    return fallback;
  }
  return `${value.toFixed(decimals)}%`;
}

export function formatNumber(value: number | null | undefined, fallback = 'Unavailable'): string {
  if (value === null || value === undefined || Number.isNaN(value)) {
    return fallback;
  }
  return new Intl.NumberFormat('en-IN').format(Math.round(value));
}

export function safeNumber(val: string | number | null | undefined): number | null {
  if (val === '' || val === null || val === undefined) return null;
  const parsed = typeof val === 'number' ? val : Number(val);
  if (Number.isNaN(parsed) || parsed < 0) return null;
  return parsed;
}
