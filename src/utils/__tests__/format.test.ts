import { describe, expect, it } from 'vitest';
import {
  advanceRecurringDate,
  formatCurrency,
  formatDisplayDate,
  formatIndianNumber,
} from '@/utils/format';

describe('format utils', () => {
  it('formats INR with Indian numbering grouping', () => {
    expect(formatIndianNumber(124500)).toBe('1,24,500');
    expect(formatCurrency(124500, 'INR')).toBe('₹1,24,500');
    expect(formatCurrency(1250000, 'INR')).toBe('₹12,50,000');
  });

  it('formats negative and signed currencies cleanly', () => {
    expect(formatCurrency(-4500, 'INR')).toBe('-₹4,500');
    expect(formatCurrency(2500, 'INR', { showSign: true })).toBe('+₹2,500');
  });

  it('formats dates across supported formats', () => {
    expect(formatDisplayDate('2026-12-10', 'DD/MM/YYYY')).toBe('10/12/2026');
    expect(formatDisplayDate('2026-12-10', 'MM/DD/YYYY')).toBe('12/10/2026');
    expect(formatDisplayDate('2026-12-10', 'YYYY-MM-DD')).toBe('2026-12-10');
  });

  it('advances recurring dates accurately for weekly, monthly, yearly', () => {
    expect(advanceRecurringDate('2026-12-10', 'weekly')).toBe('2026-12-17');
    expect(advanceRecurringDate('2026-12-10', 'monthly')).toBe('2027-01-10');
    expect(advanceRecurringDate('2026-12-10', 'yearly')).toBe('2027-12-10');
  });
});
