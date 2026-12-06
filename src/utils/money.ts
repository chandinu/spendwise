import { CurrencyCode, DateFormatOption, NumberLocaleOption } from '../types/finance';

export interface CurrencyMeta {
  code: CurrencyCode;
  name: string;
  symbol: string;
  decimals: number;
}

export const CURRENCIES: CurrencyMeta[] = [
  { code: 'LKR', name: 'Sri Lankan Rupee', symbol: 'Rs.', decimals: 2 },
  { code: 'USD', name: 'US Dollar', symbol: '$', decimals: 2 },
  { code: 'EUR', name: 'Euro', symbol: '€', decimals: 2 },
  { code: 'GBP', name: 'British Pound', symbol: '£', decimals: 2 },
  { code: 'INR', name: 'Indian Rupee', symbol: '₹', decimals: 2 },
  { code: 'AUD', name: 'Australian Dollar', symbol: 'A$', decimals: 2 },
  { code: 'SGD', name: 'Singapore Dollar', symbol: 'S$', decimals: 2 },
  { code: 'JPY', name: 'Japanese Yen', symbol: '¥', decimals: 0 },
  { code: 'CAD', name: 'Canadian Dollar', symbol: 'C$', decimals: 2 },
];

export function getCurrencyMeta(code: CurrencyCode): CurrencyMeta {
  return CURRENCIES.find((c) => c.code === code) ?? CURRENCIES[0];
}

/**
 * Convert major decimal value (e.g., 1250.50) to integer minor units (125050).
 */
export function toCents(amount: number): number {
  if (!Number.isFinite(amount)) return 0;
  return Math.round(amount * 100);
}

/**
 * Convert integer minor units (e.g., 125050) to major decimal value (1250.5).
 */
export function fromCents(cents: number): number {
  if (!Number.isFinite(cents)) return 0;
  return cents / 100;
}

/**
 * Safely parse user-entered monetary string into integer minor units (cents).
 * Strips commas and whitespace; returns null if invalid or negative when disallowNegative is true.
 */
export function parseMoneyInput(
  raw: string,
  options: { allowZero?: boolean; allowNegative?: boolean } = {}
): number | null {
  const cleaned = raw.replace(/[,\s]/g, '').trim();
  if (!cleaned) return null;
  if (!/^-?\d+(\.\d{1,2})?$/.test(cleaned)) {
    const parsed = Number(cleaned);
    if (!Number.isFinite(parsed)) return null;
    const cents = Math.round(parsed * 100);
    if (!options.allowNegative && cents < 0) return null;
    if (!options.allowZero && cents === 0) return null;
    return cents;
  }
  const cents = Math.round(Number(cleaned) * 100);
  if (!options.allowNegative && cents < 0) return null;
  if (!options.allowZero && cents === 0) return null;
  return cents;
}

export function formatMoney(
  cents: number,
  currency: CurrencyCode = 'LKR',
  locale: NumberLocaleOption = 'en-US',
  options: { showSign?: boolean; compact?: boolean } = {}
): string {
  const meta = getCurrencyMeta(currency);
  const absMajor = Math.abs(fromCents(cents));

  if (options.compact && absMajor >= 1_000_000) {
    const millions = absMajor / 1_000_000;
    const prefix = cents < 0 ? '-' : options.showSign && cents > 0 ? '+' : '';
    return `${prefix}${currency} ${millions.toFixed(2)}M`;
  }
  if (options.compact && absMajor >= 100_000) {
    const thousands = absMajor / 1_000;
    const prefix = cents < 0 ? '-' : options.showSign && cents > 0 ? '+' : '';
    return `${prefix}${currency} ${thousands.toFixed(1)}k`;
  }

  const formattedNumber = new Intl.NumberFormat(locale, {
    minimumFractionDigits: meta.decimals,
    maximumFractionDigits: meta.decimals,
  }).format(absMajor);

  const prefix = cents < 0 ? '-' : options.showSign && cents > 0 ? '+' : '';
  return `${prefix}${currency} ${formattedNumber}`;
}

export function formatNumberInput(cents: number): string {
  return (cents / 100).toFixed(2);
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

export function formatDateDisplay(
  isoDate: string,
  format: DateFormatOption = 'DD MMM YYYY'
): string {
  if (!isoDate || !/^\d{4}-\d{2}-\d{2}/.test(isoDate)) return isoDate;
  const [y, m, d] = isoDate.slice(0, 10).split('-');
  const monthIdx = Math.max(0, Math.min(11, Number(m) - 1));
  switch (format) {
    case 'YYYY-MM-DD':
      return `${y}-${m}-${d}`;
    case 'DD/MM/YYYY':
      return `${d}/${m}/${y}`;
    case 'MM/DD/YYYY':
      return `${m}/${d}/${y}`;
    case 'DD MMM YYYY':
    default:
      return `${Number(d)} ${MONTH_NAMES[monthIdx]} ${y}`;
  }
}

export function formatMonthLabel(monthKey: string): string {
  if (!/^\d{4}-\d{2}$/.test(monthKey)) return monthKey;
  const [y, m] = monthKey.split('-');
  const idx = Math.max(0, Math.min(11, Number(m) - 1));
  return `${MONTH_NAMES[idx]} ${y}`;
}

export function getTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getMonthKey(isoDate: string): string {
  return isoDate.slice(0, 7);
}

export function getCurrentMonthKey(): string {
  return getMonthKey(getTodayIso());
}

export function shiftMonthKey(monthKey: string, deltaMonths: number): string {
  const [y, m] = monthKey.split('-').map(Number);
  const date = new Date(y, m - 1 + deltaMonths, 1);
  const ny = date.getFullYear();
  const nm = String(date.getMonth() + 1).padStart(2, '0');
  return `${ny}-${nm}`;
}

export function getMonthDateRange(monthKey: string): { start: string; end: string } {
  const [y, m] = monthKey.split('-').map(Number);
  const lastDay = new Date(y, m, 0).getDate();
  return {
    start: `${monthKey}-01`,
    end: `${monthKey}-${String(lastDay).padStart(2, '0')}`,
  };
}

export function daysBetweenIso(fromIso: string, toIso: string): number {
  const a = new Date(`${fromIso.slice(0, 10)}T00:00:00Z`).getTime();
  const b = new Date(`${toIso.slice(0, 10)}T00:00:00Z`).getTime();
  return Math.round((b - a) / 86_400_000);
}
