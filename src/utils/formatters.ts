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

function trimDecimals(val: number, maxDecimals = 2): string {
  return val.toFixed(maxDecimals).replace(/\.?0+$/, '');
}

export function formatCurrency(
  value: number | null | undefined,
  currency: CurrencyCode = 'INR',
  fallback = 'Not entered'
): string {
  if (value === null || value === undefined || Number.isNaN(value) || !Number.isFinite(value)) {
    return fallback;
  }
  const cfg = CURRENCY_CONFIG[currency] ?? CURRENCY_CONFIG.INR;
  const isNegative = value < 0;
  const absVal = Math.abs(Math.round(value));
  const formatted = new Intl.NumberFormat(cfg.locale).format(absVal);
  return `${isNegative ? '-' : ''}${cfg.symbol}${formatted}`;
}

export function formatSignedCurrency(
  value: number | null | undefined,
  currency: CurrencyCode = 'INR',
  fallback = '—'
): string {
  if (value === null || value === undefined || Number.isNaN(value) || !Number.isFinite(value)) {
    return fallback;
  }
  const formatted = formatCurrency(Math.abs(value), currency, fallback);
  if (value > 0) return `+${formatted}`;
  if (value < 0) return `-${formatted}`;
  return formatted;
}

export function formatINR(value: number | null | undefined, fallback = 'Not entered'): string {
  return formatCurrency(value, 'INR', fallback);
}

/**
 * Compact Indian currency formatting: ₹1.25L, ₹2.4Cr, ₹48k (no stray space, trimmed trailing zeros).
 */
export function formatCurrencyCompact(
  value: number | null | undefined,
  currency: CurrencyCode = 'INR',
  fallback = '—'
): string {
  if (value === null || value === undefined || Number.isNaN(value) || !Number.isFinite(value)) {
    return fallback;
  }
  const cfg = CURRENCY_CONFIG[currency] ?? CURRENCY_CONFIG.INR;
  const abs = Math.abs(value);
  const sign = value < 0 ? '-' : '';
  if (currency === 'INR') {
    if (abs >= 10000000) return `${sign}₹${trimDecimals(abs / 10000000, 2)}Cr`;
    if (abs >= 100000) return `${sign}₹${trimDecimals(abs / 100000, 2)}L`;
    if (abs >= 1000) return `${sign}₹${trimDecimals(abs / 1000, 1)}k`;
    return `${sign}₹${Math.round(abs)}`;
  }
  if (abs >= 1000000) return `${sign}${cfg.symbol}${trimDecimals(abs / 1000000, 2)}M`;
  if (abs >= 1000) return `${sign}${cfg.symbol}${trimDecimals(abs / 1000, 1)}k`;
  return `${sign}${cfg.symbol}${Math.round(abs)}`;
}

export function formatINRCompact(value: number | null | undefined, fallback = '—'): string {
  return formatCurrencyCompact(value, 'INR', fallback);
}

export function formatPercent(
  value: number | null | undefined,
  decimals = 1,
  fallback = 'Not entered'
): string {
  if (value === null || value === undefined || Number.isNaN(value) || !Number.isFinite(value)) {
    return fallback;
  }
  return `${value.toFixed(decimals)}%`;
}

export function formatDeltaPct(
  current: number | null | undefined,
  previous: number | null | undefined
): { pct: number; label: string; direction: 'up' | 'down' | 'flat' } | null {
  if (
    current === null ||
    current === undefined ||
    previous === null ||
    previous === undefined ||
    !Number.isFinite(current) ||
    !Number.isFinite(previous) ||
    previous === 0
  ) {
    return null;
  }
  const pct = ((current - previous) / Math.abs(previous)) * 100;
  const rounded = Math.round(pct * 10) / 10;
  const direction = rounded > 0 ? 'up' : rounded < 0 ? 'down' : 'flat';
  const sign = rounded > 0 ? '+' : '';
  return { pct: rounded, label: `${sign}${trimDecimals(rounded, 1)}%`, direction };
}

export function formatNumber(value: number | null | undefined, fallback = 'Not entered'): string {
  if (value === null || value === undefined || Number.isNaN(value) || !Number.isFinite(value)) {
    return fallback;
  }
  return new Intl.NumberFormat('en-IN').format(Math.round(value));
}

export function formatShortDate(iso: string | null | undefined, fallback = 'Unknown date'): string {
  if (!iso) return fallback;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

export function safeNumber(val: string | number | null | undefined): number | null {
  if (val === '' || val === null || val === undefined) return null;
  const parsed = typeof val === 'number' ? val : Number(val);
  if (Number.isNaN(parsed) || !Number.isFinite(parsed) || parsed < 0) return null;
  return parsed;
}
