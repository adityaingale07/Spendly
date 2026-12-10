import type {
  AppNotification,
  Budget,
  RecurringPayment,
  SavingsGoal,
  TimeframeFilter,
  Transaction,
} from '@/types';
import { formatCurrency } from '@/utils/format';
import type { CurrencyCode } from '@/types';

export interface FinancialTotals {
  totalBalance: number;
  monthlyIncome: number;
  monthlyExpenses: number;
  monthlyNetSavings: number;
  monthlySavingsRate: number;
  prevMonthIncome: number;
  prevMonthExpenses: number;
  balanceChangePercent: number;
  incomeChangePercent: number;
  expenseChangePercent: number;
  lastUpdatedAt: string;
}

export function computePercentageChange(current: number, previous: number): number {
  if (previous === 0) {
    if (current === 0) return 0;
    return 100;
  }
  return ((current - previous) / Math.abs(previous)) * 100;
}

export function computeDashboardTotals(
  transactions: Transaction[],
  openingBalance = 0,
  referenceDate: Date = new Date()
): FinancialTotals {
  const currYear = referenceDate.getFullYear();
  const currMonth = referenceDate.getMonth(); // 0-indexed
  const prevDate = new Date(currYear, currMonth - 1, 1);
  const prevYear = prevDate.getFullYear();
  const prevMonth = prevDate.getMonth();

  let allTimeIncome = 0;
  let allTimeExpense = 0;
  let monthlyIncome = 0;
  let monthlyExpenses = 0;
  let prevMonthIncome = 0;
  let prevMonthExpenses = 0;
  let balanceBeforeThisMonth = openingBalance;
  let latestTimestamp = '';

  for (const tx of transactions) {
    const amount = Number(tx.amount) || 0;
    const d = new Date(`${tx.date.slice(0, 10)}T00:00:00`);
    const y = d.getFullYear();
    const m = d.getMonth();

    if (!latestTimestamp || tx.updated_at > latestTimestamp) {
      latestTimestamp = tx.updated_at;
    }

    if (tx.type === 'income') {
      allTimeIncome += amount;
      if (y === currYear && m === currMonth) monthlyIncome += amount;
      if (y === prevYear && m === prevMonth) prevMonthIncome += amount;
      if (y < currYear || (y === currYear && m < currMonth)) {
        balanceBeforeThisMonth += amount;
      }
    } else {
      allTimeExpense += amount;
      if (y === currYear && m === currMonth) monthlyExpenses += amount;
      if (y === prevYear && m === prevMonth) prevMonthExpenses += amount;
      if (y < currYear || (y === currYear && m < currMonth)) {
        balanceBeforeThisMonth -= amount;
      }
    }
  }

  const totalBalance = openingBalance + allTimeIncome - allTimeExpense;
  const monthlyNetSavings = monthlyIncome - monthlyExpenses;
  const monthlySavingsRate =
    monthlyIncome > 0 ? Math.max(-100, Math.min(100, (monthlyNetSavings / monthlyIncome) * 100)) : 0;

  const balanceChangePercent = computePercentageChange(totalBalance, balanceBeforeThisMonth);
  const incomeChangePercent = computePercentageChange(monthlyIncome, prevMonthIncome);
  const expenseChangePercent = computePercentageChange(monthlyExpenses, prevMonthExpenses);

  return {
    totalBalance,
    monthlyIncome,
    monthlyExpenses,
    monthlyNetSavings,
    monthlySavingsRate,
    prevMonthIncome,
    prevMonthExpenses,
    balanceChangePercent,
    incomeChangePercent,
    expenseChangePercent,
    lastUpdatedAt: latestTimestamp || new Date().toISOString(),
  };
}

export interface AnalyticsBucket {
  label: string;
  income: number;
  expense: number;
  net: number;
  balance: number;
}

export function buildTimeframeSeries(
  transactions: Transaction[],
  timeframe: TimeframeFilter,
  openingBalance = 0,
  referenceDate: Date = new Date()
): AnalyticsBucket[] {
  const sorted = [...transactions].sort((a, b) => a.date.localeCompare(b.date));

  if (timeframe === 'daily') {
    // Last 14 days
    const days: AnalyticsBucket[] = [];
    const start = new Date(referenceDate);
    start.setDate(start.getDate() - 13);
    start.setHours(0, 0, 0, 0);

    let runningBalance = openingBalance;
    const startKey = start.toISOString().slice(0, 10);
    for (const tx of sorted) {
      if (tx.date < startKey) {
        runningBalance += tx.type === 'income' ? tx.amount : -tx.amount;
      }
    }

    for (let i = 0; i < 14; i++) {
      const d = new Date(start);
      d.setDate(start.getDate() + i);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
        d.getDate()
      ).padStart(2, '0')}`;
      let income = 0;
      let expense = 0;
      for (const tx of sorted) {
        if (tx.date === key) {
          if (tx.type === 'income') income += tx.amount;
          else expense += tx.amount;
        }
      }
      runningBalance += income - expense;
      days.push({
        label: d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' }),
        income,
        expense,
        net: income - expense,
        balance: runningBalance,
      });
    }
    return days;
  }

  if (timeframe === 'weekly') {
    // Last 8 weeks
    const buckets: AnalyticsBucket[] = [];
    const endOfToday = new Date(referenceDate);
    endOfToday.setHours(23, 59, 59, 999);
    const earliest = new Date(referenceDate);
    earliest.setDate(earliest.getDate() - 7 * 8 + 1);
    earliest.setHours(0, 0, 0, 0);

    let runningBalance = openingBalance;
    const earliestKey = earliest.toISOString().slice(0, 10);
    for (const tx of sorted) {
      if (tx.date < earliestKey) {
        runningBalance += tx.type === 'income' ? tx.amount : -tx.amount;
      }
    }

    for (let w = 0; w < 8; w++) {
      const wStart = new Date(earliest);
      wStart.setDate(earliest.getDate() + w * 7);
      const wEnd = new Date(wStart);
      wEnd.setDate(wStart.getDate() + 6);

      const sKey = `${wStart.getFullYear()}-${String(wStart.getMonth() + 1).padStart(2, '0')}-${String(
        wStart.getDate()
      ).padStart(2, '0')}`;
      const eKey = `${wEnd.getFullYear()}-${String(wEnd.getMonth() + 1).padStart(2, '0')}-${String(
        wEnd.getDate()
      ).padStart(2, '0')}`;

      let income = 0;
      let expense = 0;
      for (const tx of sorted) {
        if (tx.date >= sKey && tx.date <= eKey) {
          if (tx.type === 'income') income += tx.amount;
          else expense += tx.amount;
        }
      }
      runningBalance += income - expense;
      buckets.push({
        label: `${wStart.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })}`,
        income,
        expense,
        net: income - expense,
        balance: runningBalance,
      });
    }
    return buckets;
  }

  if (timeframe === 'monthly') {
    // Last 12 months
    const buckets: AnalyticsBucket[] = [];
    const startMonth = new Date(referenceDate.getFullYear(), referenceDate.getMonth() - 11, 1);
    const startKey = `${startMonth.getFullYear()}-${String(startMonth.getMonth() + 1).padStart(2, '0')}-01`;

    let runningBalance = openingBalance;
    for (const tx of sorted) {
      if (tx.date < startKey) {
        runningBalance += tx.type === 'income' ? tx.amount : -tx.amount;
      }
    }

    for (let i = 0; i < 12; i++) {
      const d = new Date(startMonth.getFullYear(), startMonth.getMonth() + i, 1);
      const prefix = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      let income = 0;
      let expense = 0;
      for (const tx of sorted) {
        if (tx.date.startsWith(prefix)) {
          if (tx.type === 'income') income += tx.amount;
          else expense += tx.amount;
        }
      }
      runningBalance += income - expense;
      buckets.push({
        label: d.toLocaleDateString('en-IN', { month: 'short', year: '2-digit' }),
        income,
        expense,
        net: income - expense,
        balance: runningBalance,
      });
    }
    return buckets;
  }

  // Yearly: last 5 years
  const currentYear = referenceDate.getFullYear();
  const startYear = currentYear - 4;
  let runningBalance = openingBalance;
  for (const tx of sorted) {
    const y = Number(tx.date.slice(0, 4));
    if (y < startYear) {
      runningBalance += tx.type === 'income' ? tx.amount : -tx.amount;
    }
  }

  const buckets: AnalyticsBucket[] = [];
  for (let y = startYear; y <= currentYear; y++) {
    const prefix = String(y);
    let income = 0;
    let expense = 0;
    for (const tx of sorted) {
      if (tx.date.startsWith(prefix)) {
        if (tx.type === 'income') income += tx.amount;
        else expense += tx.amount;
      }
    }
    runningBalance += income - expense;
    buckets.push({
      label: String(y),
      income,
      expense,
      net: income - expense,
      balance: runningBalance,
    });
  }
  return buckets;
}

export function filterTransactionsByTimeframe(
  transactions: Transaction[],
  timeframe: TimeframeFilter,
  referenceDate: Date = new Date()
): Transaction[] {
  const ref = new Date(referenceDate);
  ref.setHours(23, 59, 59, 999);
  const start = new Date(referenceDate);

  if (timeframe === 'daily') {
    start.setDate(start.getDate() - 13);
  } else if (timeframe === 'weekly') {
    start.setDate(start.getDate() - 55);
  } else if (timeframe === 'monthly') {
    start.setMonth(start.getMonth() - 11, 1);
  } else {
    start.setFullYear(start.getFullYear() - 4, 0, 1);
  }

  const startKey = `${start.getFullYear()}-${String(start.getMonth() + 1).padStart(2, '0')}-${String(
    start.getDate()
  ).padStart(2, '0')}`;

  return transactions.filter((tx) => tx.date >= startKey);
}

export function computeCategoryBreakdown(
  transactions: Transaction[],
  type: 'expense' | 'income' = 'expense'
): Array<{ category: string; amount: number; count: number; percentage: number }> {
  const filtered = transactions.filter((tx) => tx.type === type);
  const total = filtered.reduce((sum, tx) => sum + tx.amount, 0);
  const map = new Map<string, { amount: number; count: number }>();

  for (const tx of filtered) {
    const prev = map.get(tx.category) ?? { amount: 0, count: 0 };
    map.set(tx.category, { amount: prev.amount + tx.amount, count: prev.count + 1 });
  }

  return Array.from(map.entries())
    .map(([category, data]) => ({
      category,
      amount: data.amount,
      count: data.count,
      percentage: total > 0 ? (data.amount / total) * 100 : 0,
    }))
    .sort((a, b) => b.amount - a.amount);
}

export function computeBudgetSpend(
  budget: Budget,
  transactions: Transaction[]
): { spent: number; remaining: number; percentage: number; status: 'healthy' | 'warning' | 'exceeded' } {
  const prefix = `${budget.year}-${String(budget.month).padStart(2, '0')}`;
  const spent = transactions
    .filter((tx) => {
      if (tx.type !== 'expense') return false;
      if (!tx.date.startsWith(prefix)) return false;
      if (budget.category === 'Overall') return true;
      return tx.category === budget.category;
    })
    .reduce((sum, tx) => sum + tx.amount, 0);

  const remaining = budget.amount - spent;
  const percentage = budget.amount > 0 ? (spent / budget.amount) * 100 : 0;
  const status: 'healthy' | 'warning' | 'exceeded' =
    percentage >= 100 ? 'exceeded' : percentage >= 75 ? 'warning' : 'healthy';

  return { spent, remaining, percentage, status };
}

export function buildNotifications(
  transactions: Transaction[],
  budgets: Budget[],
  goals: SavingsGoal[],
  recurring: RecurringPayment[],
  currency: CurrencyCode
): AppNotification[] {
  const alerts: AppNotification[] = [];
  const now = new Date();
  const currMonth = now.getMonth() + 1;
  const currYear = now.getFullYear();

  // Budget warnings for current month
  const currentBudgets = budgets.filter((b) => b.month === currMonth && b.year === currYear);
  for (const budget of currentBudgets) {
    const { spent, percentage, status } = computeBudgetSpend(budget, transactions);
    if (status === 'exceeded') {
      alerts.push({
        id: `budget-exceeded-${budget.id}`,
        title: `${budget.category} budget exceeded`,
        description: `Spent ${formatCurrency(spent, currency)} of ${formatCurrency(
          budget.amount,
          currency
        )} (${Math.round(percentage)}%).`,
        severity: 'danger',
        route: '/budgets',
        timestamp: 'This month',
      });
    } else if (status === 'warning') {
      alerts.push({
        id: `budget-warn-${budget.id}`,
        title: `${budget.category} budget at ${Math.round(percentage)}%`,
        description: `${formatCurrency(budget.amount - spent, currency)} remaining for ${budget.category}.`,
        severity: 'warning',
        route: '/budgets',
        timestamp: 'This month',
      });
    }
  }

  // Upcoming recurring payments within 7 days
  const todayStr = now.toISOString().slice(0, 10);
  const in7Days = new Date(now);
  in7Days.setDate(in7Days.getDate() + 7);
  const limitStr = in7Days.toISOString().slice(0, 10);

  for (const item of recurring) {
    if (!item.is_active) continue;
    if (item.next_payment_date >= todayStr && item.next_payment_date <= limitStr) {
      alerts.push({
        id: `rec-due-${item.id}`,
        title: `Upcoming ${item.type === 'expense' ? 'payment' : 'credit'}: ${item.title}`,
        description: `${formatCurrency(item.amount, currency)} scheduled on ${item.next_payment_date}.`,
        severity: 'info',
        route: '/recurring',
        timestamp: item.next_payment_date,
      });
    }
  }

  // Completed savings goals
  for (const goal of goals) {
    if (goal.status === 'completed' || goal.current_amount >= goal.target_amount) {
      alerts.push({
        id: `goal-done-${goal.id}`,
        title: `Goal achieved: ${goal.title}`,
        description: `Reached target of ${formatCurrency(goal.target_amount, currency)}.`,
        severity: 'success',
        route: '/savings',
        timestamp: 'Completed',
      });
    }
  }

  return alerts;
}
