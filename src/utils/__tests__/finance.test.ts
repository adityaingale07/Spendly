import { describe, expect, it } from 'vitest';
import { createInitialDemoState } from '@/services/demoData';
import {
  buildNotifications,
  buildTimeframeSeries,
  computeBudgetSpend,
  computeCategoryBreakdown,
  computeDashboardTotals,
} from '@/utils/finance';
import type { Budget, Transaction } from '@/types';

const SAMPLE_TX: Transaction[] = [
  {
    id: '1',
    user_id: 'u1',
    title: 'Salary',
    amount: 100000,
    type: 'income',
    category: 'Salary',
    date: '2026-12-01',
    payment_method: 'Bank Transfer',
    notes: '',
    created_at: '2026-12-01T00:00:00Z',
    updated_at: '2026-12-01T00:00:00Z',
  },
  {
    id: '2',
    user_id: 'u1',
    title: 'Rent',
    amount: 30000,
    type: 'expense',
    category: 'Bills',
    date: '2026-12-02',
    payment_method: 'Bank Transfer',
    notes: '',
    created_at: '2026-12-02T00:00:00Z',
    updated_at: '2026-12-02T00:00:00Z',
  },
  {
    id: '3',
    user_id: 'u1',
    title: 'Groceries',
    amount: 10000,
    type: 'expense',
    category: 'Food',
    date: '2026-12-05',
    payment_method: 'UPI',
    notes: '',
    created_at: '2026-12-05T00:00:00Z',
    updated_at: '2026-12-05T00:00:00Z',
  },
  {
    id: '4',
    user_id: 'u1',
    title: 'Nov Salary',
    amount: 90000,
    type: 'income',
    category: 'Salary',
    date: '2026-11-01',
    payment_method: 'Bank Transfer',
    notes: '',
    created_at: '2026-11-01T00:00:00Z',
    updated_at: '2026-11-01T00:00:00Z',
  },
];

describe('finance calculations', () => {
  it('computes dashboard totals and monthly savings rate accurately', () => {
    const ref = new Date('2026-12-10T12:00:00');
    const totals = computeDashboardTotals(SAMPLE_TX, 50000, ref);

    // Total balance = 50000 + 100000 + 90000 - 30000 - 10000 = 200000
    expect(totals.totalBalance).toBe(200000);
    expect(totals.monthlyIncome).toBe(100000);
    expect(totals.monthlyExpenses).toBe(40000);
    expect(totals.monthlyNetSavings).toBe(60000);
    expect(totals.monthlySavingsRate).toBe(60);
  });

  it('computes category breakdown sorted descending with accurate percentages', () => {
    const breakdown = computeCategoryBreakdown(SAMPLE_TX, 'expense');
    expect(breakdown).toHaveLength(2);
    expect(breakdown[0].category).toBe('Bills');
    expect(breakdown[0].amount).toBe(30000);
    expect(breakdown[0].percentage).toBe(75);
    expect(breakdown[1].category).toBe('Food');
    expect(breakdown[1].percentage).toBe(25);
  });

  it('computes real budget spend and status thresholds', () => {
    const foodBudget: Budget = {
      id: 'b1',
      user_id: 'u1',
      category: 'Food',
      amount: 12000,
      month: 12,
      year: 2026,
      created_at: '',
      updated_at: '',
    };
    const res = computeBudgetSpend(foodBudget, SAMPLE_TX);
    expect(res.spent).toBe(10000);
    expect(res.remaining).toBe(2000);
    expect(res.status).toBe('warning'); // 83.3% >= 75%

    const overallBudget: Budget = {
      ...foodBudget,
      id: 'b2',
      category: 'Overall',
      amount: 35000,
    };
    const overallRes = computeBudgetSpend(overallBudget, SAMPLE_TX);
    expect(overallRes.spent).toBe(40000);
    expect(overallRes.status).toBe('exceeded');
  });

  it('builds timeframe series for daily, weekly, monthly, and yearly filters', () => {
    const ref = new Date('2026-12-10T12:00:00');
    expect(buildTimeframeSeries(SAMPLE_TX, 'daily', 0, ref)).toHaveLength(14);
    expect(buildTimeframeSeries(SAMPLE_TX, 'weekly', 0, ref)).toHaveLength(8);
    expect(buildTimeframeSeries(SAMPLE_TX, 'monthly', 0, ref)).toHaveLength(12);
    expect(buildTimeframeSeries(SAMPLE_TX, 'yearly', 0, ref)).toHaveLength(5);
  });

  it('generates financial alerts from initial demo state budgets, recurring items, and completed goals', () => {
    const demo = createInitialDemoState();
    const alerts = buildNotifications(
      demo.transactions,
      demo.budgets,
      demo.savingsGoals,
      demo.recurringPayments,
      'INR'
    );
    expect(alerts.length).toBeGreaterThan(0);
    expect(alerts.some((a) => a.route === '/savings')).toBe(true);
    expect(alerts.some((a) => a.route === '/recurring')).toBe(true);
  });
});
