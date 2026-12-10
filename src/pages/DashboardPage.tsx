import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  ArrowDownLeft,
  ArrowRight,
  ArrowUpRight,
  Calendar,
  Landmark,
  Minus,
  PiggyBank,
  Plus,
  TrendingDown,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { BankChartTooltip } from '@/components/charts/BankChartTooltip';
import { TransactionModal } from '@/components/modals/TransactionModal';
import { AnimatedCounter } from '@/components/ui/AnimatedCounter';
import { EmptyState } from '@/components/ui/EmptyState';
import { DashboardSkeleton } from '@/components/ui/Skeleton';
import { useFinance } from '@/context/FinanceContext';
import { useTheme } from '@/context/ThemeContext';
import type { TimeframeFilter, Transaction } from '@/types';
import { getCategoryMeta } from '@/utils/categories';
import {
  buildTimeframeSeries,
  computeBudgetSpend,
  computeCategoryBreakdown,
  computeDashboardTotals,
  filterTransactionsByTimeframe,
} from '@/utils/finance';
import {
  formatCurrency,
  formatDisplayDate,
  formatRelativeTimestamp,
} from '@/utils/format';

const TIMEFRAME_OPTIONS: Array<{ value: TimeframeFilter; label: string }> = [
  { value: 'daily', label: 'Daily' },
  { value: 'weekly', label: 'Weekly' },
  { value: 'monthly', label: 'Monthly' },
  { value: 'yearly', label: 'Yearly' },
];

export const DashboardPage: React.FC = () => {
  const {
    profile,
    transactions,
    budgets,
    savingsGoals,
    currency,
    dateFormat,
    loading,
    setQuickModal,
  } = useFinance();
  const { theme, chartPalette } = useTheme();

  const [timeframe, setTimeframe] = useState<TimeframeFilter>('monthly');
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);

  const openingBalance = profile?.opening_balance ?? 0;

  const totals = useMemo(
    () => computeDashboardTotals(transactions, openingBalance),
    [transactions, openingBalance]
  );

  const series = useMemo(
    () => buildTimeframeSeries(transactions, timeframe, openingBalance),
    [transactions, timeframe, openingBalance]
  );

  const timeframeTransactions = useMemo(
    () => filterTransactionsByTimeframe(transactions, timeframe),
    [transactions, timeframe]
  );

  const expenseBreakdown = useMemo(
    () => computeCategoryBreakdown(timeframeTransactions, 'expense'),
    [timeframeTransactions]
  );

  const recentTransactions = useMemo(
    () =>
      [...transactions]
        .sort((a, b) => b.date.localeCompare(a.date) || b.created_at.localeCompare(a.created_at))
        .slice(0, 6),
    [transactions]
  );

  const currentMonthBudgets = useMemo(() => {
    const now = new Date();
    const m = now.getMonth() + 1;
    const y = now.getFullYear();
    return budgets
      .filter((b) => b.month === m && b.year === y)
      .slice(0, 3)
      .map((b) => ({ budget: b, ...computeBudgetSpend(b, transactions) }));
  }, [budgets, transactions]);

  if (loading && transactions.length === 0) {
    return <DashboardSkeleton />;
  }

  const isPositiveBalanceChange = totals.balanceChangePercent >= 0;

  return (
    <div className="space-y-6">
      {/* Row 1: Primary Balance Card + Quick Actions Deck */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* Main Balance Hero Card */}
        <section
          aria-label="Total Available Balance"
          className="xl:col-span-8 bank-card p-5 sm:p-7 flex flex-col justify-between gap-6 min-w-0"
        >
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
            <div className="space-y-2 min-w-0">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-text-secondary">
                <Landmark className="w-4 h-4 text-accent-green shrink-0" />
                <span>Total Available Balance</span>
              </div>

              <div className="text-[28px] sm:text-4xl lg:text-[42px] font-extrabold tracking-tight text-text-primary leading-none break-words">
                <AnimatedCounter
                  value={totals.totalBalance}
                  formatter={(v) => formatCurrency(v, currency)}
                />
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <span
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold tabular-nums ${
                    isPositiveBalanceChange
                      ? 'bg-accent-green-soft text-accent-green'
                      : 'bg-accent-danger-soft text-accent-danger'
                  }`}
                >
                  {isPositiveBalanceChange ? (
                    <TrendingUp className="w-3.5 h-3.5" />
                  ) : (
                    <TrendingDown className="w-3.5 h-3.5" />
                  )}
                  <span>
                    {isPositiveBalanceChange ? '+' : ''}
                    {totals.balanceChangePercent.toFixed(1)}% this month
                  </span>
                </span>

                <span className="inline-flex items-center gap-1.5 text-xs text-text-secondary">
                  <Calendar className="w-3.5 h-3.5" />
                  <span>{formatRelativeTimestamp(totals.lastUpdatedAt)}</span>
                </span>
              </div>
            </div>

            <div className="w-full sm:w-auto flex sm:flex-col items-center sm:items-end justify-between gap-2 bg-bg-elevated border border-border rounded-xl px-4 py-3 shrink-0">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-text-secondary">
                Account Currency
              </span>
              <span className="text-sm font-bold text-text-primary">{currency} · Primary Ledger</span>
            </div>
          </div>

          {/* Embedded Balance Trend Sparkline */}
          <div>
            <div className="flex items-center justify-between text-xs text-text-secondary mb-2">
              <span className="font-medium">Balance Trend ({timeframe})</span>
              <span className="tabular-nums">
                Opening Base: {formatCurrency(openingBalance, currency)}
              </span>
            </div>
            {transactions.length === 0 && openingBalance === 0 ? (
              <div className="h-32 w-full rounded-xl bg-bg-elevated/60 border border-border-subtle flex flex-col items-center justify-center text-center px-4">
                <p className="text-xs font-semibold text-text-primary">No balance history yet</p>
                <p className="text-[11px] text-text-secondary mt-0.5">
                  Add an income or expense entry to visualize your running balance trajectory.
                </p>
              </div>
            ) : (
              <div className="h-32 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={series} margin={{ top: 6, right: 6, left: 0, bottom: 0 }}>
                    <defs>
                      <linearGradient id="balanceTrendFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor={chartPalette.income} stopOpacity={0.22} />
                        <stop offset="100%" stopColor={chartPalette.income} stopOpacity={0.0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid
                      stroke={chartPalette.grid}
                      strokeDasharray="3 3"
                      vertical={false}
                      opacity={0.55}
                    />
                    <XAxis
                      dataKey="label"
                      tick={{ fill: chartPalette.axis, fontSize: 11 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis hide domain={['auto', 'auto']} />
                    <Tooltip content={<BankChartTooltip currency={currency} />} />
                    <Area
                      type="monotone"
                      dataKey="balance"
                      name="Balance"
                      stroke={chartPalette.income}
                      strokeWidth={2.2}
                      fill="url(#balanceTrendFill)"
                      activeDot={{ r: 4, strokeWidth: 0 }}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
        </section>

        {/* Quick Actions & Wealth Pulse */}
        <section
          aria-label="Quick Actions"
          className="xl:col-span-4 bank-card p-5 sm:p-6 flex flex-col justify-between gap-5 min-w-0"
        >
          <div>
            <h2 className="text-sm font-bold text-text-primary">Quick Actions</h2>
            <p className="text-xs text-text-secondary mt-0.5">
              Execute common financial workflows immediately
            </p>

            <div className="grid grid-cols-2 gap-3 mt-4">
              <button
                type="button"
                onClick={() => setQuickModal('expense')}
                className="group p-3.5 rounded-xl bg-bg-elevated border border-border hover:border-accent-danger/50 text-left transition-all hover:-translate-y-0.5"
              >
                <div className="w-8 h-8 rounded-lg bg-accent-danger-soft text-accent-danger flex items-center justify-center mb-2.5">
                  <ArrowUpRight className="w-4 h-4" />
                </div>
                <p className="text-xs font-bold text-text-primary">Add Expense</p>
                <p className="text-[11px] text-text-secondary mt-0.5">Log outflow</p>
              </button>

              <button
                type="button"
                onClick={() => setQuickModal('income')}
                className="group p-3.5 rounded-xl bg-bg-elevated border border-border hover:border-accent-green/50 text-left transition-all hover:-translate-y-0.5"
              >
                <div className="w-8 h-8 rounded-lg bg-accent-green-soft text-accent-green flex items-center justify-center mb-2.5">
                  <ArrowDownLeft className="w-4 h-4" />
                </div>
                <p className="text-xs font-bold text-text-primary">Add Income</p>
                <p className="text-[11px] text-text-secondary mt-0.5">Record credit</p>
              </button>

              <button
                type="button"
                onClick={() => setQuickModal('budget')}
                className="group p-3.5 rounded-xl bg-bg-elevated border border-border hover:border-accent-blue/50 text-left transition-all hover:-translate-y-0.5"
              >
                <div className="w-8 h-8 rounded-lg bg-accent-blue-soft text-accent-blue flex items-center justify-center mb-2.5">
                  <Wallet className="w-4 h-4" />
                </div>
                <p className="text-xs font-bold text-text-primary">Create Budget</p>
                <p className="text-[11px] text-text-secondary mt-0.5">Set monthly cap</p>
              </button>

              <button
                type="button"
                onClick={() => setQuickModal('goal')}
                className="group p-3.5 rounded-xl bg-bg-elevated border border-border hover:border-accent-green/50 text-left transition-all hover:-translate-y-0.5"
              >
                <div className="w-8 h-8 rounded-lg bg-accent-green-soft text-accent-green flex items-center justify-center mb-2.5">
                  <PiggyBank className="w-4 h-4" />
                </div>
                <p className="text-xs font-bold text-text-primary">Add Savings Goal</p>
                <p className="text-[11px] text-text-secondary mt-0.5">Target reserve</p>
              </button>
            </div>
          </div>

          <div className="pt-4 border-t border-border-subtle flex items-center justify-between text-xs">
            <span className="text-text-secondary">
              {savingsGoals.filter((g) => g.status === 'active').length} active savings targets
            </span>
            <Link
              to="/savings"
              className="font-semibold text-accent-green inline-flex items-center gap-1 hover:underline"
            >
              <span>Inspect</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </section>
      </div>

      {/* Row 2: 4 Financial Summary Cards */}
      <section aria-label="Monthly Financial Summary" className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {/* Total Income */}
        <div className="bank-card p-5 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-text-secondary">Monthly Income</span>
            <div className="w-8 h-8 rounded-lg bg-accent-green-soft text-accent-green flex items-center justify-center">
              <ArrowDownLeft className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-text-primary">
            <AnimatedCounter
              value={totals.monthlyIncome}
              formatter={(v) => formatCurrency(v, currency)}
            />
          </div>
          <p className="text-xs text-text-secondary flex items-center gap-1.5">
            <span
              className={`font-semibold tabular-nums ${
                totals.incomeChangePercent >= 0 ? 'text-accent-green' : 'text-accent-danger'
              }`}
            >
              {totals.incomeChangePercent >= 0 ? '+' : ''}
              {totals.incomeChangePercent.toFixed(1)}%
            </span>
            <span>vs previous month</span>
          </p>
        </div>

        {/* Total Expenses */}
        <div className="bank-card p-5 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-text-secondary">Monthly Expenses</span>
            <div className="w-8 h-8 rounded-lg bg-accent-danger-soft text-accent-danger flex items-center justify-center">
              <ArrowUpRight className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-text-primary">
            <AnimatedCounter
              value={totals.monthlyExpenses}
              formatter={(v) => formatCurrency(v, currency)}
            />
          </div>
          <p className="text-xs text-text-secondary flex items-center gap-1.5">
            <span
              className={`font-semibold tabular-nums ${
                totals.expenseChangePercent <= 0 ? 'text-accent-green' : 'text-accent-danger'
              }`}
            >
              {totals.expenseChangePercent >= 0 ? '+' : ''}
              {totals.expenseChangePercent.toFixed(1)}%
            </span>
            <span>vs previous month</span>
          </p>
        </div>

        {/* Net Savings */}
        <div className="bank-card p-5 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-text-secondary">Net Savings</span>
            <div className="w-8 h-8 rounded-lg bg-accent-blue-soft text-accent-blue flex items-center justify-center">
              <Wallet className="w-4 h-4" />
            </div>
          </div>
          <div
            className={`text-2xl font-bold ${
              totals.monthlyNetSavings >= 0 ? 'text-text-primary' : 'text-accent-danger'
            }`}
          >
            <AnimatedCounter
              value={totals.monthlyNetSavings}
              formatter={(v) => formatCurrency(v, currency)}
            />
          </div>
          <p className="text-xs text-text-secondary">Current month retained surplus</p>
        </div>

        {/* Monthly Savings Rate */}
        <div className="bank-card p-5 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-text-secondary">Monthly Savings Rate</span>
            <div className="w-8 h-8 rounded-lg bg-accent-green-soft text-accent-green flex items-center justify-center">
              <Activity className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-accent-green">
            <AnimatedCounter
              value={totals.monthlySavingsRate}
              formatter={(v) => `${v.toFixed(1)}%`}
            />
          </div>
          <div className="w-full h-1.5 rounded-full bg-bg-elevated overflow-hidden">
            <div
              className="h-full rounded-full bg-accent-green transition-all duration-500"
              style={{ width: `${Math.max(0, Math.min(100, totals.monthlySavingsRate))}%` }}
            />
          </div>
        </div>
      </section>

      {/* Financial Analytics Filter Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
        <div>
          <h2 className="text-base font-bold text-text-primary">Financial Analytics</h2>
          <p className="text-xs text-text-secondary">
            Cashflow velocity, spending trends, and category composition
          </p>
        </div>

        <div
          className="w-full sm:w-auto grid grid-cols-4 sm:inline-flex items-center p-1 rounded-xl bg-bg-card border border-border self-start"
          role="group"
          aria-label="Analytics timeframe"
        >
          {TIMEFRAME_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => setTimeframe(opt.value)}
              className={`px-2 sm:px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all text-center ${
                timeframe === opt.value
                  ? 'bg-accent-green text-accent-green-fg shadow-sm'
                  : 'text-text-secondary hover:text-text-primary'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Row 3: Income vs Expense Chart + Category Breakdown */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* Income vs Expense */}
        <div className="xl:col-span-7 bank-card p-5 sm:p-6 min-w-0">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
            <div>
              <h3 className="text-sm font-bold text-text-primary">Income vs Expense</h3>
              <p className="text-xs text-text-secondary">Comparative cashflow by {timeframe} window</p>
            </div>
            <div className="flex items-center gap-4 text-xs shrink-0">
              <span className="flex items-center gap-1.5 text-text-secondary">
                <span className="w-2.5 h-2.5 rounded-sm bg-accent-green" />
                Income
              </span>
              <span className="flex items-center gap-1.5 text-text-secondary">
                <span className="w-2.5 h-2.5 rounded-sm bg-accent-danger" />
                Expense
              </span>
            </div>
          </div>

          {timeframeTransactions.length === 0 ? (
            <div className="h-72 w-full rounded-xl bg-bg-elevated/50 border border-border-subtle flex flex-col items-center justify-center text-center px-4 gap-2">
              <Activity className="w-6 h-6 text-text-muted" />
              <p className="text-xs font-semibold text-text-primary">
                No cashflow activity in this {timeframe} window
              </p>
              <p className="text-[11px] text-text-secondary max-w-xs">
                Record income or expenses to compare monthly inflows and outflows.
              </p>
            </div>
          ) : (
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={series} barGap={6} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                  <CartesianGrid stroke={chartPalette.grid} strokeDasharray="3 3" vertical={false} />
                  <XAxis
                    dataKey="label"
                    tick={{ fill: chartPalette.axis, fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fill: chartPalette.axis, fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={(v) => formatCurrency(Number(v), currency, { compact: true })}
                  />
                  <Tooltip content={<BankChartTooltip currency={currency} />} />
                  <Bar
                    dataKey="income"
                    name="Income"
                    fill={chartPalette.income}
                    radius={[5, 5, 0, 0]}
                    maxBarSize={24}
                  />
                  <Bar
                    dataKey="expense"
                    name="Expense"
                    fill={chartPalette.expense}
                    radius={[5, 5, 0, 0]}
                    maxBarSize={24}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* Category-wise Expense Breakdown */}
        <div className="xl:col-span-5 bank-card p-5 sm:p-6 flex flex-col min-w-0">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h3 className="text-sm font-bold text-text-primary">Category-wise Expenses</h3>
              <p className="text-xs text-text-secondary">Distribution across spending categories</p>
            </div>
            <Link to="/expenses" className="text-xs font-semibold text-accent-green hover:underline">
              Details
            </Link>
          </div>

          {expenseBreakdown.length === 0 ? (
            <div className="flex-1 flex items-center justify-center py-8 text-xs text-text-secondary">
              No expense records in this {timeframe} window.
            </div>
          ) : (
            <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
              <div className="h-52 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={expenseBreakdown}
                      dataKey="amount"
                      nameKey="category"
                      innerRadius={52}
                      outerRadius={78}
                      paddingAngle={2.5}
                      stroke="none"
                    >
                      {expenseBreakdown.map((entry, idx) => (
                        <Cell
                          key={entry.category}
                          fill={
                            getCategoryMeta(entry.category, theme).color ||
                            chartPalette.series[idx % chartPalette.series.length]
                          }
                        />
                      ))}
                    </Pie>
                    <Tooltip content={<BankChartTooltip currency={currency} />} />
                  </PieChart>
                </ResponsiveContainer>
              </div>

              <div className="space-y-2.5 max-h-56 overflow-y-auto pr-1">
                {expenseBreakdown.slice(0, 6).map((item) => {
                  const meta = getCategoryMeta(item.category, theme);
                  return (
                    <div key={item.category} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="flex items-center gap-2 font-medium text-text-primary truncate">
                          <span
                            className="w-2.5 h-2.5 rounded-full shrink-0"
                            style={{ backgroundColor: meta.color }}
                          />
                          <span className="truncate">{item.category}</span>
                        </span>
                        <span className="font-semibold tabular-nums text-text-secondary">
                          {item.percentage.toFixed(1)}%
                        </span>
                      </div>
                      <div className="text-[11px] font-medium tabular-nums text-text-secondary pl-4">
                        {formatCurrency(item.amount, currency)}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Row 4: Monthly Spending Trends + Financial Activity Graph */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Monthly Spending Trends */}
        <div className="bank-card p-5 sm:p-6 min-w-0">
          <div className="mb-4">
            <h3 className="text-sm font-bold text-text-primary">Spending Trends</h3>
            <p className="text-xs text-text-secondary">Outflow trajectory over {timeframe} intervals</p>
          </div>
          {expenseBreakdown.length === 0 ? (
            <div className="h-60 w-full rounded-xl bg-bg-elevated/50 border border-border-subtle flex flex-col items-center justify-center text-center px-4 gap-1.5">
              <TrendingDown className="w-5 h-5 text-text-muted" />
              <p className="text-xs font-semibold text-text-primary">No spending trends yet</p>
              <p className="text-[11px] text-text-secondary">
                No expenses recorded in this {timeframe} window.
              </p>
            </div>
          ) : (
            <div className="h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={series} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                  <defs>
                    <linearGradient id="expenseTrendFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor={chartPalette.expense} stopOpacity={0.22} />
                      <stop offset="100%" stopColor={chartPalette.expense} stopOpacity={0.0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid stroke={chartPalette.grid} strokeDasharray="3 3" vertical={false} />
                  <XAxis
                    dataKey="label"
                    tick={{ fill: chartPalette.axis, fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fill: chartPalette.axis, fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={(v) => formatCurrency(Number(v), currency, { compact: true })}
                  />
                  <Tooltip content={<BankChartTooltip currency={currency} />} />
                  <Area
                    type="monotone"
                    dataKey="expense"
                    name="Spending"
                    stroke={chartPalette.expense}
                    strokeWidth={2.2}
                    fill="url(#expenseTrendFill)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* Financial Activity Graph (Net Cashflow) */}
        <div className="bank-card p-5 sm:p-6 min-w-0">
          <div className="mb-4">
            <h3 className="text-sm font-bold text-text-primary">Financial Activity Graph</h3>
            <p className="text-xs text-text-secondary">Net cashflow (surplus/deficit) per interval</p>
          </div>
          {timeframeTransactions.length === 0 ? (
            <div className="h-60 w-full rounded-xl bg-bg-elevated/50 border border-border-subtle flex flex-col items-center justify-center text-center px-4 gap-1.5">
              <TrendingUp className="w-5 h-5 text-text-muted" />
              <p className="text-xs font-semibold text-text-primary">No financial activity yet</p>
              <p className="text-[11px] text-text-secondary">
                Net surplus and deficit trends appear once transactions are logged.
              </p>
            </div>
          ) : (
            <div className="h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={series} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                  <defs>
                    <linearGradient id="netActivityFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor={chartPalette.balance} stopOpacity={0.24} />
                      <stop offset="100%" stopColor={chartPalette.balance} stopOpacity={0.0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid stroke={chartPalette.grid} strokeDasharray="3 3" vertical={false} />
                  <XAxis
                    dataKey="label"
                    tick={{ fill: chartPalette.axis, fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fill: chartPalette.axis, fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={(v) => formatCurrency(Number(v), currency, { compact: true })}
                  />
                  <Tooltip content={<BankChartTooltip currency={currency} />} />
                  <Area
                    type="monotone"
                    dataKey="net"
                    name="Net Flow"
                    stroke={chartPalette.balance}
                    strokeWidth={2.2}
                    fill="url(#netActivityFill)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      {/* Row 5: Recent Transactions + Budget Pulse */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* Recent Transactions */}
        <div className="xl:col-span-8 bank-card p-5 sm:p-6 min-w-0">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-bold text-text-primary">Recent Transactions</h3>
              <p className="text-xs text-text-secondary">Latest credits and debits on your account</p>
            </div>
            <Link
              to="/transactions"
              className="inline-flex items-center gap-1 text-xs font-semibold text-accent-green hover:underline"
            >
              <span>View all</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {recentTransactions.length === 0 ? (
            <EmptyState
              icon={Wallet}
              title="No transactions yet"
              description="Record your first income or expense to populate your financial dashboard."
              actionLabel="Add Expense"
              onAction={() => setQuickModal('expense')}
            />
          ) : (
            <div className="divide-y divide-border-subtle">
              {recentTransactions.map((tx) => {
                const meta = getCategoryMeta(tx.category, theme);
                const Icon = meta.icon;
                const isIncome = tx.type === 'income';

                return (
                  <button
                    key={tx.id}
                    type="button"
                    onClick={() => setEditingTx(tx)}
                    className="w-full py-3 px-2 -mx-2 rounded-xl hover:bg-bg-hover transition-colors flex items-center justify-between gap-3 text-left"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border border-border"
                        style={{ backgroundColor: 'var(--bg-elevated)', color: meta.color }}
                      >
                        <Icon className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-text-primary truncate">{tx.title}</p>
                        <div className="flex flex-wrap items-center gap-2 text-xs text-text-secondary mt-0.5">
                          <span>{tx.category}</span>
                          <span>•</span>
                          <span>{formatDisplayDate(tx.date, dateFormat)}</span>
                          <span className="hidden sm:inline">•</span>
                          <span className="hidden sm:inline px-1.5 py-0.5 rounded bg-bg-elevated border border-border text-[11px]">
                            {tx.payment_method}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <span
                        className={`inline-flex items-center gap-0.5 text-sm font-bold tabular-nums ${
                          isIncome ? 'text-accent-green' : 'text-accent-danger'
                        }`}
                      >
                        {isIncome ? (
                          <Plus className="w-3.5 h-3.5" />
                        ) : (
                          <Minus className="w-3.5 h-3.5" />
                        )}
                        {formatCurrency(tx.amount, currency)}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Current Month Budgets Snapshot */}
        <div className="xl:col-span-4 bank-card p-5 sm:p-6 flex flex-col justify-between min-w-0">
          <div>
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-sm font-bold text-text-primary">Monthly Budget Pulse</h3>
                <p className="text-xs text-text-secondary">Real-time threshold tracking</p>
              </div>
              <Link to="/budgets" className="text-xs font-semibold text-accent-green hover:underline">
                Manage
              </Link>
            </div>

            {currentMonthBudgets.length === 0 ? (
              <div className="py-8 text-center space-y-3">
                <p className="text-xs text-text-secondary">
                  No budgets configured for this month yet.
                </p>
                <button
                  type="button"
                  onClick={() => setQuickModal('budget')}
                  className="px-3.5 py-2 rounded-xl bg-bg-elevated border border-border text-xs font-semibold text-text-primary hover:bg-bg-hover"
                >
                  Create Budget
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                {currentMonthBudgets.map(({ budget, spent, percentage, status }) => {
                  const barColor =
                    status === 'exceeded'
                      ? 'bg-accent-danger'
                      : status === 'warning'
                        ? 'bg-accent-warning'
                        : 'bg-accent-green';

                  return (
                    <div key={budget.id} className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-semibold text-text-primary truncate">{budget.category}</span>
                        <span className="tabular-nums text-text-secondary shrink-0">
                          {formatCurrency(spent, currency)} / {formatCurrency(budget.amount, currency)}
                        </span>
                      </div>
                      <div className="w-full h-2 rounded-full bg-bg-elevated overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-500 ${barColor}`}
                          style={{ width: `${Math.min(100, percentage)}%` }}
                        />
                      </div>
                      <div className="flex items-center justify-between text-[11px] text-text-secondary">
                        <span>{Math.round(percentage)}% utilized</span>
                        <span
                          className={
                            status === 'exceeded'
                              ? 'text-accent-danger font-semibold'
                              : status === 'warning'
                                ? 'text-accent-warning font-semibold'
                                : 'text-accent-green font-semibold'
                          }
                        >
                          {status === 'exceeded'
                            ? `Over by ${formatCurrency(spent - budget.amount, currency)}`
                            : `${formatCurrency(budget.amount - spent, currency)} left`}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="pt-4 mt-4 border-t border-border-subtle flex items-center justify-between text-xs">
            <span className="text-text-secondary">Need deeper insights?</span>
            <Link
              to="/analytics"
              className="font-semibold text-accent-blue inline-flex items-center gap-1 hover:underline"
            >
              <span>Open Analytics</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </div>

      <TransactionModal
        isOpen={Boolean(editingTx)}
        onClose={() => setEditingTx(null)}
        editingTransaction={editingTx}
      />
    </div>
  );
};
