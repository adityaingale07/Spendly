import { beforeEach, describe, expect, it } from 'vitest';
import { isResetConfirmationValid } from '@/components/modals/ResetDataModal';
import { createInitialDemoState, DEMO_STORAGE_KEY, saveDemoState } from '@/services/demoData';
import { financeService } from '@/services/financeService';
import { computeDashboardTotals } from '@/utils/finance';

// Mock localStorage in Node test environment
const memoryStorage = new Map<string, string>();
Object.defineProperty(globalThis, 'localStorage', {
  value: {
    getItem: (key: string) => memoryStorage.get(key) ?? null,
    setItem: (key: string, value: string) => {
      memoryStorage.set(key, String(value));
    },
    removeItem: (key: string) => {
      memoryStorage.delete(key);
    },
    clear: () => {
      memoryStorage.clear();
    },
  },
  configurable: true,
});

describe('Data Management & Reset Service', () => {
  beforeEach(() => {
    memoryStorage.clear();
    const initial = createInitialDemoState();
    saveDemoState(initial);
  });

  it('Reset Transactions clears all income and expense transactions while preserving budgets, goals, and recurring schedules', async () => {
    const initial = JSON.parse(localStorage.getItem(DEMO_STORAGE_KEY) || '{}');
    const result = await financeService.resetUserData(
      initial.profile.id,
      'transactions',
      true
    );

    expect(result.deleted_transactions).toBe(initial.transactions.length);
    expect(result.deleted_budgets).toBe(0);

    const after = await financeService.fetchAllUserData(initial.profile.id, true);
    expect(after.transactions).toHaveLength(0);
    expect(after.budgets.length).toBeGreaterThan(0);
    expect(after.savingsGoals.length).toBeGreaterThan(0);
    expect(after.recurringPayments.length).toBeGreaterThan(0);
    expect(after.profile.currency).toBe('INR');
  });

  it('Reset Financial Data clears all 5 financial domains, zeroes opening_balance, and preserves profile & theme', async () => {
    const initial = JSON.parse(localStorage.getItem(DEMO_STORAGE_KEY) || '{}');
    const result = await financeService.resetUserData(
      initial.profile.id,
      'financial_data',
      true
    );

    expect(result.deleted_transactions).toBeGreaterThan(0);
    expect(result.deleted_budgets).toBeGreaterThan(0);
    expect(result.deleted_savings_goals).toBeGreaterThan(0);
    expect(result.deleted_savings_contributions).toBeGreaterThan(0);
    expect(result.deleted_recurring_payments).toBeGreaterThan(0);

    const after = await financeService.fetchAllUserData(initial.profile.id, true);
    expect(after.transactions).toHaveLength(0);
    expect(after.budgets).toHaveLength(0);
    expect(after.savingsGoals).toHaveLength(0);
    expect(after.savingsContributions).toHaveLength(0);
    expect(after.recurringPayments).toHaveLength(0);
    expect(after.profile.opening_balance).toBe(0);
    expect(after.profile.email).toBe(initial.profile.email);
    expect(after.profile.currency).toBe('INR');
    expect(after.profile.theme_preference).toBe('dark');

    const totals = computeDashboardTotals(after.transactions, after.profile.opening_balance);
    expect(totals.totalBalance).toBe(0);
    expect(totals.monthlyIncome).toBe(0);
    expect(totals.monthlyExpenses).toBe(0);
    expect(totals.monthlyNetSavings).toBe(0);
    expect(totals.monthlySavingsRate).toBe(0);
  });

  it('Start Fresh restores workspace to initial empty state while keeping account settings intact', async () => {
    const initial = JSON.parse(localStorage.getItem(DEMO_STORAGE_KEY) || '{}');
    await financeService.resetUserData(initial.profile.id, 'start_fresh', true);

    const after = await financeService.fetchAllUserData(initial.profile.id, true);
    expect(after.transactions).toHaveLength(0);
    expect(after.budgets).toHaveLength(0);
    expect(after.savingsGoals).toHaveLength(0);
    expect(after.savingsContributions).toHaveLength(0);
    expect(after.recurringPayments).toHaveLength(0);
    expect(after.profile.opening_balance).toBe(0);
    expect(after.profile.full_name).toBe(initial.profile.full_name);
  });

  it('requires exact uppercase RESET confirmation word for Financial Data and Start Fresh', () => {
    expect(isResetConfirmationValid('transactions', '')).toBe(true);
    expect(isResetConfirmationValid('financial_data', '')).toBe(false);
    expect(isResetConfirmationValid('financial_data', 'reset')).toBe(false);
    expect(isResetConfirmationValid('financial_data', 'REST')).toBe(false);
    expect(isResetConfirmationValid('financial_data', 'RESET')).toBe(true);
    expect(isResetConfirmationValid('start_fresh', 'reset')).toBe(false);
    expect(isResetConfirmationValid('start_fresh', 'RESET')).toBe(true);
  });
});
