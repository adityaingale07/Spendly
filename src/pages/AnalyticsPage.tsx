import React, { useMemo, useState } from 'react';
import {
  ArrowDownRight,
  ArrowUpRight,
  BarChart3,
  Layers,
  Percent,
  TrendingUp,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { BankChartTooltip } from '@/components/charts/BankChartTooltip';
import { AnimatedCounter } from '@/components/ui/AnimatedCounter';
import { EmptyState } from '@/components/ui/EmptyState';
import { useFinance } from '@/context/FinanceContext';
import { useTheme } from '@/context/ThemeContext';
import { getCategoryMeta } from '@/utils/categories';
import {
  buildTimeframeSeries,
  computeCategoryBreakdown,
  computePercentageChange,
} from '@/utils/finance';
import { formatCurrency } from '@/utils/format';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export const AnalyticsPage: React.FC = () => {
  const { transactions, profile, currency } = useFinance();
  const { theme, chartPalette } = useTheme();

  const availableYears = useMemo(() => {
    const years = new Set<number>([new Date().getFullYear()]);
    for (const tx of transactions) {
      const y = Number(tx.date.slice(0, 4));
      if (!Number.isNaN(y)) years.add(y);
    }
    return Array.from(years).sort((a, b) => b - a);
  }, [transactions]);

  const [selectedYear, setSelectedYear] = useState<number>(availableYears[0] ?? new Date().getFullYear());

  const yearTransactions = useMemo(
    () => transactions.filter((tx) => tx.date.startsWith(String(selectedYear))),
    [transactions, selectedYear]
  );

  const monthlySeries = useMemo(() => {
    const months = Array.from({ length: 12 }, (_, idx) => {
      const d = new Date(selectedYear, idx, 1);
      const prefix = `${selectedYear}-${String(idx + 1).padStart(2, '0')}`;
      let income = 0;
      let expense = 0;
      for (const tx of yearTransactions) {
        if (tx.date.startsWith(prefix)) {
          if (tx.type === 'income') income += tx.amount;
          else expense += tx.amount;
        }
      }
      const savingsRate = income > 0 ? Math.max(-100, ((income - expense) / income) * 100) : 0;
      return {
        label: d.toLocaleDateString('en-IN', { month: 'short' }),
        income,
        expense,
        net: income - expense,
        savingsRate: Number(savingsRate.toFixed(1)),
      };
    });
    return months;
  }, [yearTransactions, selectedYear]);

  // Day-of-week spending patterns
  const weekdayPatterns = useMemo(() => {
    const totals = Array.from({ length: 7 }, () => ({ amount: 0, count: 0 }));
    for (const tx of yearTransactions) {
      if (tx.type !== 'expense') continue;
      const day = new Date(`${tx.date}T00:00:00`).getDay();
      if (day >= 0 && day <= 6) {
        totals[day].amount += tx.amount;
        totals[day].count += 1;
      }
    }
    return WEEKDAYS.map((day, idx) => ({
      day,
      amount: totals[idx].amount,
      count: totals[idx].count,
    }));
  }, [yearTransactions]);

  const topCategories = useMemo(
    () => computeCategoryBreakdown(yearTransactions, 'expense'),
    [yearTransactions]
  );

  // Month-over-Month Category Comparison (current month vs previous month)
  const monthlyCategoryComparison = useMemo(() => {
    const now = new Date();
    const currPrefix = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    const prevDate = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const prevPrefix = `${prevDate.getFullYear()}-${String(prevDate.getMonth() + 1).padStart(2, '0')}`;

    const map = new Map<string, { curr: number; prev: number }>();
    for (const tx of transactions) {
      if (tx.type !== 'expense') continue;
      if (tx.date.startsWith(currPrefix)) {
        const entry = map.get(tx.category) ?? { curr: 0, prev: 0 };
        entry.curr += tx.amount;
        map.set(tx.category, entry);
      } else if (tx.date.startsWith(prevPrefix)) {
        const entry = map.get(tx.category) ?? { curr: 0, prev: 0 };
        entry.prev += tx.amount;
        map.set(tx.category, entry);
      }
    }

    return Array.from(map.entries())
      .map(([category, vals]) => ({
        category,
        current: vals.curr,
        previous: vals.prev,
        changePct: computePercentageChange(vals.curr, vals.prev),
      }))
      .sort((a, b) => b.current - a.current);
  }, [transactions]);

  const yearlyBalanceSeries = useMemo(
    () => buildTimeframeSeries(transactions, 'monthly', profile?.opening_balance ?? 0),
    [transactions, profile?.opening_balance]
  );

  const summary = useMemo(() => {
    let income = 0;
    let expense = 0;
    for (const tx of yearTransactions) {
      if (tx.type === 'income') income += tx.amount;
      else expense += tx.amount;
    }
    const net = income - expense;
    const rate = income > 0 ? (net / income) * 100 : 0;
    const activeMonths = monthlySeries.filter((m) => m.expense > 0).length || 1;
    const avgMonthlySpend = expense / activeMonths;
    return { income, expense, net, rate, avgMonthlySpend };
  }, [yearTransactions, monthlySeries]);

  if (transactions.length === 0) {
    return (
      <EmptyState
        icon={BarChart3}
        title="No analytical data available yet"
        description="Add income and expense entries to unlock spending patterns, savings rate trends, and category comparisons."
      />
    );
  }

  return (
    <div className="space-y-6">
      {/* Top Year Filter & Context */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-text-primary">Deep Financial Intelligence</h2>
          <p className="text-xs text-text-secondary">
            Computed directly from your verified transaction ledger
          </p>
        </div>

        <div className="flex items-center justify-between sm:justify-start gap-2">
          <label htmlFor="analytics-year" className="text-xs font-semibold text-text-secondary">
            Fiscal Year
          </label>
          <select
            id="analytics-year"
            value={selectedYear}
            onChange={(e) => setSelectedYear(Number(e.target.value))}
            className="bank-input px-3 py-1.5 text-sm font-semibold"
          >
            {availableYears.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bank-card p-5 space-y-1.5">
          <span className="text-xs font-semibold text-text-secondary">
            {selectedYear} Total Income
          </span>
          <div className="text-2xl font-bold text-accent-green">
            <AnimatedCounter
              value={summary.income}
              formatter={(v) => formatCurrency(v, currency)}
            />
          </div>
          <p className="text-xs text-text-secondary">Gross inflows recorded</p>
        </div>

        <div className="bank-card p-5 space-y-1.5">
          <span className="text-xs font-semibold text-text-secondary">
            {selectedYear} Total Expenses
          </span>
          <div className="text-2xl font-bold text-accent-danger">
            <AnimatedCounter
              value={summary.expense}
              formatter={(v) => formatCurrency(v, currency)}
            />
          </div>
          <p className="text-xs text-text-secondary">
            Avg {formatCurrency(summary.avgMonthlySpend, currency)} / active mo
          </p>
        </div>

        <div className="bank-card p-5 space-y-1.5">
          <span className="text-xs font-semibold text-text-secondary">Annual Net Retained</span>
          <div className="text-2xl font-bold text-text-primary">
            <AnimatedCounter
              value={summary.net}
              formatter={(v) => formatCurrency(v, currency)}
            />
          </div>
          <p className="text-xs text-text-secondary">Inflows minus outflows</p>
        </div>

        <div className="bank-card p-5 space-y-1.5">
          <span className="text-xs font-semibold text-text-secondary flex items-center justify-between">
            <span>Annual Savings Rate</span>
            <Percent className="w-4 h-4 text-accent-green" />
          </span>
          <div className="text-2xl font-bold text-accent-blue">
            <AnimatedCounter
              value={summary.rate}
              formatter={(v) => `${v.toFixed(1)}%`}
            />
          </div>
          <p className="text-xs text-text-secondary">Capital retention efficiency</p>
        </div>
      </div>

      {/* Monthly Income vs Expense & Savings Rate Trajectory */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <div className="xl:col-span-7 bank-card p-5 sm:p-6 min-w-0">
          <div className="mb-4">
            <h3 className="text-sm font-bold text-text-primary">
              Monthly Income vs Expense ({selectedYear})
            </h3>
            <p className="text-xs text-text-secondary">
              Full 12-month cashflow performance comparison
            </p>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthlySeries} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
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
                  radius={[4, 4, 0, 0]}
                  maxBarSize={18}
                />
                <Bar
                  dataKey="expense"
                  name="Expense"
                  fill={chartPalette.expense}
                  radius={[4, 4, 0, 0]}
                  maxBarSize={18}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="xl:col-span-5 bank-card p-5 sm:p-6 min-w-0">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-bold text-text-primary">Savings Rate Progression</h3>
              <p className="text-xs text-text-secondary">Monthly savings percentage (%)</p>
            </div>
            <TrendingUp className="w-4 h-4 text-accent-green" />
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={monthlySeries} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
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
                  tickFormatter={(v) => `${v}%`}
                />
                <Tooltip content={<BankChartTooltip currency={currency} isPercentage />} />
                <Line
                  type="monotone"
                  dataKey="savingsRate"
                  name="Savings Rate"
                  stroke={chartPalette.income}
                  strokeWidth={2.5}
                  dot={{ r: 3.5, fill: chartPalette.income }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Spending Patterns by Day of Week & Category Analysis */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <div className="xl:col-span-5 bank-card p-5 sm:p-6 min-w-0">
          <div className="mb-4">
            <h3 className="text-sm font-bold text-text-primary">Weekday Spending Patterns</h3>
            <p className="text-xs text-text-secondary">
              Which days of the week drive highest outflows
            </p>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={weekdayPatterns} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                <CartesianGrid stroke={chartPalette.grid} strokeDasharray="3 3" vertical={false} />
                <XAxis
                  dataKey="day"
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
                  dataKey="amount"
                  name="Spend"
                  fill={chartPalette.balance}
                  radius={[6, 6, 0, 0]}
                  maxBarSize={28}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Top Spending Categories Ranked */}
        <div className="xl:col-span-7 bank-card p-5 sm:p-6 min-w-0">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-bold text-text-primary">Top Spending Categories</h3>
              <p className="text-xs text-text-secondary">
                Category concentration and average ticket size in {selectedYear}
              </p>
            </div>
            <Layers className="w-4 h-4 text-accent-blue" />
          </div>

          {topCategories.length === 0 ? (
            <p className="text-xs text-text-secondary py-12 text-center">
              No expense entries recorded for {selectedYear}.
            </p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-center">
              <div className="md:col-span-5 h-56 min-w-0">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={topCategories}
                      dataKey="amount"
                      nameKey="category"
                      innerRadius={52}
                      outerRadius={82}
                      paddingAngle={2}
                      stroke="none"
                    >
                      {topCategories.map((entry, idx) => (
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

              <div className="md:col-span-7 space-y-3 min-w-0">
                {topCategories.slice(0, 6).map((cat) => {
                  const meta = getCategoryMeta(cat.category, theme);
                  const Icon = meta.icon;
                  return (
                    <div key={cat.category} className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <div className="flex items-center gap-2 font-semibold text-text-primary min-w-0">
                          <Icon className="w-3.5 h-3.5 shrink-0" style={{ color: meta.color }} />
                          <span className="truncate">{cat.category}</span>
                          <span className="text-[11px] font-normal text-text-secondary shrink-0">
                            ({cat.count} txns)
                          </span>
                        </div>
                        <div className="tabular-nums font-bold text-text-primary shrink-0">
                          {formatCurrency(cat.amount, currency)}
                        </div>
                      </div>
                      <div className="flex items-center justify-between sm:justify-start gap-2">
                        <div className="flex-1 h-1.5 rounded-full bg-bg-elevated overflow-hidden">
                          <div
                            className="h-full rounded-full"
                            style={{
                              width: `${Math.min(100, cat.percentage)}%`,
                              backgroundColor: meta.color,
                            }}
                          />
                        </div>
                        <span className="text-[11px] font-medium tabular-nums text-text-secondary w-11 text-right">
                          {cat.percentage.toFixed(1)}%
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Month-over-Month Category Comparison Table + Rolling Wealth Curve */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <div className="xl:col-span-7 bank-card p-5 sm:p-6 min-w-0">
          <div className="mb-4">
            <h3 className="text-sm font-bold text-text-primary">Monthly Category Comparison</h3>
            <p className="text-xs text-text-secondary">
              Current month spending compared against previous month
            </p>
          </div>

          {monthlyCategoryComparison.length === 0 ? (
            <p className="text-xs text-text-secondary py-8 text-center">
              Insufficient data across current and previous month.
            </p>
          ) : (
            <>
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-border text-text-secondary uppercase tracking-wider text-[11px]">
                      <th className="py-2.5 pr-4 font-semibold">Category</th>
                      <th className="py-2.5 px-3 font-semibold text-right">Previous Month</th>
                      <th className="py-2.5 px-3 font-semibold text-right">Current Month</th>
                      <th className="py-2.5 pl-3 font-semibold text-right">Variance</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border-subtle">
                    {monthlyCategoryComparison.map((row) => {
                      const higher = row.current > row.previous;
                      return (
                        <tr key={row.category} className="hover:bg-bg-hover/60 transition-colors">
                          <td className="py-3 pr-4 font-semibold text-text-primary">{row.category}</td>
                          <td className="py-3 px-3 text-right tabular-nums text-text-secondary">
                            {formatCurrency(row.previous, currency)}
                          </td>
                          <td className="py-3 px-3 text-right tabular-nums font-semibold text-text-primary">
                            {formatCurrency(row.current, currency)}
                          </td>
                          <td className="py-3 pl-3 text-right tabular-nums">
                            <span
                              className={`inline-flex items-center gap-0.5 px-2 py-0.5 rounded-md font-semibold ${
                                higher
                                  ? 'bg-accent-danger-soft text-accent-danger'
                                  : 'bg-accent-green-soft text-accent-green'
                              }`}
                            >
                              {higher ? (
                                <ArrowUpRight className="w-3 h-3" />
                              ) : (
                                <ArrowDownRight className="w-3 h-3" />
                              )}
                              {row.changePct >= 0 ? '+' : ''}
                              {row.changePct.toFixed(1)}%
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div className="md:hidden divide-y divide-border-subtle">
                {monthlyCategoryComparison.map((row) => {
                  const higher = row.current > row.previous;
                  return (
                    <div key={row.category} className="py-3 first:pt-0 last:pb-0 space-y-1.5 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-text-primary truncate">{row.category}</span>
                        <span
                          className={`inline-flex items-center gap-0.5 px-2 py-0.5 rounded-md font-semibold tabular-nums shrink-0 ${
                            higher
                              ? 'bg-accent-danger-soft text-accent-danger'
                              : 'bg-accent-green-soft text-accent-green'
                          }`}
                        >
                          {higher ? (
                            <ArrowUpRight className="w-3 h-3" />
                          ) : (
                            <ArrowDownRight className="w-3 h-3" />
                          )}
                          {row.changePct >= 0 ? '+' : ''}
                          {row.changePct.toFixed(1)}%
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2 text-[11px] tabular-nums text-text-secondary">
                        <span>Prev: {formatCurrency(row.previous, currency)}</span>
                        <span className="font-semibold text-text-primary">
                          Curr: {formatCurrency(row.current, currency)}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </div>

        <div className="xl:col-span-5 bank-card p-5 sm:p-6 min-w-0">
          <div className="mb-4">
            <h3 className="text-sm font-bold text-text-primary">12-Month Net Balance Trajectory</h3>
            <p className="text-xs text-text-secondary">Cumulative liquidity growth curve</p>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={yearlyBalanceSeries} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                <defs>
                  <linearGradient id="wealthCurveFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={chartPalette.income} stopOpacity={0.22} />
                    <stop offset="100%" stopColor={chartPalette.income} stopOpacity={0.0} />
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
                  dataKey="balance"
                  name="Net Balance"
                  stroke={chartPalette.income}
                  strokeWidth={2.2}
                  fill="url(#wealthCurveFill)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
};
