import type { CurrencyCode, DateFormatOption } from '@/types';

const CURRENCY_CONFIG: Record<CurrencyCode, { locale: string; symbol: string; name: string }> = {
  INR: { locale: 'en-IN', symbol: '₹', name: 'Indian Rupee (INR)' },
  USD: { locale: 'en-US', symbol: '$', name: 'US Dollar (USD)' },
  EUR: { locale: 'de-DE', symbol: '€', name: 'Euro (EUR)' },
  GBP: { locale: 'en-GB', symbol: '£', name: 'British Pound (GBP)' },
  AED: { locale: 'en-AE', symbol: 'AED ', name: 'UAE Dirham (AED)' },
  SGD: { locale: 'en-SG', symbol: 'S$', name: 'Singapore Dollar (SGD)' },
};

export const SUPPORTED_CURRENCIES: Array<{ code: CurrencyCode; label: string; symbol: string }> =
  (Object.keys(CURRENCY_CONFIG) as CurrencyCode[]).map((code) => ({
    code,
    label: CURRENCY_CONFIG[code].name,
    symbol: CURRENCY_CONFIG[code].symbol,
  }));

export function getCurrencySymbol(currency: CurrencyCode = 'INR'): string {
  return CURRENCY_CONFIG[currency]?.symbol ?? '₹';
}

export function formatCurrency(
  amount: number,
  currency: CurrencyCode = 'INR',
  options?: { compact?: boolean; decimals?: number; showSign?: boolean }
): string {
  const safeAmount = Number.isFinite(amount) ? amount : 0;
  const cfg = CURRENCY_CONFIG[currency] ?? CURRENCY_CONFIG.INR;
  const decimals = options?.decimals ?? (Math.abs(safeAmount) % 1 === 0 ? 0 : 2);

  if (options?.compact) {
    const abs = Math.abs(safeAmount);
    const sign = safeAmount < 0 ? '-' : options?.showSign && safeAmount > 0 ? '+' : '';
    if (currency === 'INR') {
      if (abs >= 1e7) return `${sign}₹${(abs / 1e7).toFixed(2)} Cr`;
      if (abs >= 1e5) return `${sign}₹${(abs / 1e5).toFixed(2)} L`;
      if (abs >= 1e3) return `${sign}₹${(abs / 1e3).toFixed(1)}K`;
    } else {
      if (abs >= 1e6) return `${sign}${cfg.symbol}${(abs / 1e6).toFixed(2)}M`;
      if (abs >= 1e3) return `${sign}${cfg.symbol}${(abs / 1e3).toFixed(1)}K`;
    }
  }

  const formatter = new Intl.NumberFormat(cfg.locale, {
    style: 'currency',
    currency,
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });

  const formatted = formatter.format(Math.abs(safeAmount));
  if (safeAmount < 0) return `-${formatted}`;
  if (options?.showSign && safeAmount > 0) return `+${formatted}`;
  return formatted;
}

export function formatIndianNumber(value: number, decimals = 0): string {
  const safe = Number.isFinite(value) ? value : 0;
  return new Intl.NumberFormat('en-IN', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(safe);
}

export function formatDisplayDate(
  isoDate: string,
  format: DateFormatOption = 'DD/MM/YYYY'
): string {
  if (!isoDate) return '—';
  const clean = isoDate.slice(0, 10);
  const parts = clean.split('-');
  if (parts.length !== 3) return isoDate;
  const [yyyy, mm, dd] = parts;
  if (format === 'YYYY-MM-DD') return `${yyyy}-${mm}-${dd}`;
  if (format === 'MM/DD/YYYY') return `${mm}/${dd}/${yyyy}`;
  return `${dd}/${mm}/${yyyy}`;
}

export function formatShortMonthDay(isoDate: string): string {
  if (!isoDate) return '';
  const date = new Date(`${isoDate.slice(0, 10)}T00:00:00`);
  if (Number.isNaN(date.getTime())) return isoDate;
  return date.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
}

export function formatMonthYear(month: number, year: number): string {
  const date = new Date(year, month - 1, 1);
  return date.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
}

export function formatRelativeTimestamp(isoTimestamp: string): string {
  const date = new Date(isoTimestamp);
  if (Number.isNaN(date.getTime())) return 'Recently updated';
  const diffMs = Date.now() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  if (diffMins < 1) return 'Updated just now';
  if (diffMins < 60) return `Updated ${diffMins}m ago`;
  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) return `Updated ${diffHours}h ago`;
  return `Updated ${date.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })}`;
}

export function toIsoDate(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function advanceRecurringDate(
  isoDate: string,
  frequency: 'weekly' | 'monthly' | 'yearly'
): string {
  const base = new Date(`${isoDate.slice(0, 10)}T00:00:00`);
  if (Number.isNaN(base.getTime())) return toIsoDate();
  if (frequency === 'weekly') {
    base.setDate(base.getDate() + 7);
  } else if (frequency === 'monthly') {
    base.setMonth(base.getMonth() + 1);
  } else {
    base.setFullYear(base.getFullYear() + 1);
  }
  return toIsoDate(base);
}
