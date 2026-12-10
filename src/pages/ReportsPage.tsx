import React, { useMemo, useState } from 'react';
import {
  Download,
  FileSpreadsheet,
  Printer,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import { EmptyState } from '@/components/ui/EmptyState';
import { useFinance } from '@/context/FinanceContext';
import { useToast } from '@/context/ToastContext';
import { computeCategoryBreakdown } from '@/utils/finance';
import { buildCsvContent, downloadCsvFile } from '@/utils/csv';
import { formatCurrency, formatDisplayDate, formatMonthYear } from '@/utils/format';

type ReportScope = 'monthly_income' | 'monthly_expense' | 'yearly_summary' | 'full_ledger';

const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

export const ReportsPage: React.FC = () => {
  const { transactions, currency, dateFormat } = useFinance();
  const { showToast } = useToast();

  const now = new Date();
  const [scope, setScope] = useState<ReportScope>('monthly_expense');
  const [selectedMonth, setSelectedMonth] = useState<number>(now.getMonth() + 1);
  const [selectedYear, setSelectedYear] = useState<number>(now.getFullYear());

  const availableYears = useMemo(() => {
    const years = new Set<number>([now.getFullYear()]);
    for (const tx of transactions) {
      const y = Number(tx.date.slice(0, 4));
      if (!Number.isNaN(y)) years.add(y);
    }
    return Array.from(years).sort((a, b) => b - a);
  }, [transactions]);

  const monthPrefix = `${selectedYear}-${String(selectedMonth).padStart(2, '0')}`;

  const monthlyIncomeTx = useMemo(
    () =>
      transactions
        .filter((tx) => tx.type === 'income' && tx.date.startsWith(monthPrefix))
        .sort((a, b) => b.date.localeCompare(a.date)),
    [transactions, monthPrefix]
  );

  const monthlyExpenseTx = useMemo(
    () =>
      transactions
        .filter((tx) => tx.type === 'expense' && tx.date.startsWith(monthPrefix))
        .sort((a, b) => b.date.localeCompare(a.date)),
    [transactions, monthPrefix]
  );

  const yearlyRows = useMemo(() => {
    return MONTHS.map((monthName, idx) => {
      const prefix = `${selectedYear}-${String(idx + 1).padStart(2, '0')}`;
      let income = 0;
      let expense = 0;
      let count = 0;
      for (const tx of transactions) {
        if (!tx.date.startsWith(prefix)) continue;
        count += 1;
        if (tx.type === 'income') income += tx.amount;
        else expense += tx.amount;
      }
      const net = income - expense;
      const savingsRate = income > 0 ? (net / income) * 100 : 0;
      return {
        month: monthName,
        income,
        expense,
        net,
        savingsRate,
        count,
      };
    });
  }, [transactions, selectedYear]);

  const activeMonthlyList = scope === 'monthly_income' ? monthlyIncomeTx : monthlyExpenseTx;
  const activeCategoryBreakdown = useMemo(() => {
    if (scope === 'monthly_income') return computeCategoryBreakdown(monthlyIncomeTx, 'income');
    if (scope === 'monthly_expense') return computeCategoryBreakdown(monthlyExpenseTx, 'expense');
    return [];
  }, [scope, monthlyIncomeTx, monthlyExpenseTx]);

  const exportTransactionsCsv = (rows: typeof transactions, filename: string) => {
    const csv = buildCsvContent(
      ['Date', 'Title', 'Type', 'Category', 'Payment Method', 'Amount', 'Currency', 'Notes'],
      rows.map((tx) => [
        tx.date,
        tx.title,
        tx.type,
        tx.category,
        tx.payment_method,
        tx.amount.toFixed(2),
        currency,
        tx.notes,
      ])
    );
    downloadCsvFile(filename, csv);
    showToast({
      title: 'CSV exported',
      description: `Downloaded ${filename}.csv (${rows.length} rows).`,
      variant: 'success',
    });
  };

  const exportYearlyCsv = () => {
    const csv = buildCsvContent(
      ['Month', 'Year', 'Total Income', 'Total Expense', 'Net Savings', 'Savings Rate (%)', 'Transactions', 'Currency'],
      yearlyRows.map((r) => [
        r.month,
        selectedYear,
        r.income.toFixed(2),
        r.expense.toFixed(2),
        r.net.toFixed(2),
        r.savingsRate.toFixed(1),
        r.count,
        currency,
      ])
    );
    const filename = `spendly-yearly-report-${selectedYear}`;
    downloadCsvFile(filename, csv);
    showToast({
      title: 'Yearly report exported',
      description: `Downloaded ${filename}.csv.`,
      variant: 'success',
    });
  };

  const handlePrimaryExport = () => {
    if (scope === 'monthly_income') {
      exportTransactionsCsv(monthlyIncomeTx, `spendly-income-${monthPrefix}`);
    } else if (scope === 'monthly_expense') {
      exportTransactionsCsv(monthlyExpenseTx, `spendly-expenses-${monthPrefix}`);
    } else if (scope === 'yearly_summary') {
      exportYearlyCsv();
    } else {
      exportTransactionsCsv(transactions, `spendly-full-ledger-${selectedYear}`);
    }
  };

  const yearlyTotals = useMemo(() => {
    return yearlyRows.reduce(
      (acc, r) => ({
        income: acc.income + r.income,
        expense: acc.expense + r.expense,
        net: acc.net + r.net,
      }),
      { income: 0, expense: 0, net: 0 }
    );
  }, [yearlyRows]);

  return (
    <div className="space-y-6">
      {/* Header & Export Actions */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-text-primary">Financial Statements & CSV Reports</h2>
          <p className="text-xs text-text-secondary">
            Generate monthly income, monthly expense, and yearly statements from live data
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 no-print">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-border bg-bg-card hover:bg-bg-hover text-xs font-semibold text-text-primary transition-colors"
          >
            <Printer className="w-4 h-4" />
            <span>Print Statement</span>
          </button>

          <button
            type="button"
            onClick={handlePrimaryExport}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-accent-green text-accent-green-fg text-xs sm:text-sm font-semibold hover:opacity-90 transition-opacity"
          >
            <Download className="w-4 h-4" />
            <span>Export Current CSV</span>
          </button>
        </div>
      </div>

      {/* Report Type Selector & Period Controls */}
      <div className="bank-card p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4 no-print">
        <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-1.5">
          {[
            { id: 'monthly_expense' as const, label: 'Monthly Expense Report' },
            { id: 'monthly_income' as const, label: 'Monthly Income Report' },
            { id: 'yearly_summary' as const, label: 'Yearly Financial Report' },
            { id: 'full_ledger' as const, label: 'Full Ledger CSV' },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setScope(item.id)}
              className={`px-3 sm:px-3.5 py-2 rounded-xl text-xs font-semibold transition-all text-center ${
                scope === item.id
                  ? 'bg-accent-green text-accent-green-fg'
                  : 'bg-bg-elevated text-text-secondary hover:text-text-primary'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-2 sm:flex items-center gap-2.5 w-full lg:w-auto">
          {(scope === 'monthly_expense' || scope === 'monthly_income') && (
            <select
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(Number(e.target.value))}
              aria-label="Report month"
              className="bank-input w-full sm:w-auto px-3 py-1.5 text-xs font-semibold"
            >
              {MONTHS.map((m, i) => (
                <option key={m} value={i + 1}>
                  {m}
                </option>
              ))}
            </select>
          )}

          <select
            value={selectedYear}
            onChange={(e) => setSelectedYear(Number(e.target.value))}
            aria-label="Report year"
            className="bank-input w-full sm:w-auto px-3 py-1.5 text-xs font-semibold"
          >
            {availableYears.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Report Content */}
      {transactions.length === 0 ? (
        <EmptyState
          icon={FileSpreadsheet}
          title="No transactions to report"
          description="Once you record income or expenses, Spendly compiles monthly and yearly CSV statements automatically."
        />
      ) : scope === 'yearly_summary' ? (
        <div className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bank-card p-5">
              <p className="text-xs font-semibold text-text-secondary">
                {selectedYear} Gross Income
              </p>
              <p className="text-2xl font-bold text-accent-green mt-1 tabular-nums">
                {formatCurrency(yearlyTotals.income, currency)}
              </p>
            </div>
            <div className="bank-card p-5">
              <p className="text-xs font-semibold text-text-secondary">
                {selectedYear} Gross Expenses
              </p>
              <p className="text-2xl font-bold text-accent-danger mt-1 tabular-nums">
                {formatCurrency(yearlyTotals.expense, currency)}
              </p>
            </div>
            <div className="bank-card p-5">
              <p className="text-xs font-semibold text-text-secondary">
                {selectedYear} Net Surplus
              </p>
              <p className="text-2xl font-bold text-text-primary mt-1 tabular-nums">
                {formatCurrency(yearlyTotals.net, currency)}
              </p>
            </div>
          </div>

          <div className="bank-card overflow-hidden">
            <div className="px-5 py-4 border-b border-border flex items-center justify-between">
              <h3 className="text-sm font-bold text-text-primary">
                Annual Statement — {selectedYear}
              </h3>
              <button
                type="button"
                onClick={exportYearlyCsv}
                className="text-xs font-semibold text-accent-green hover:underline inline-flex items-center gap-1"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download CSV</span>
              </button>
            </div>
            <div className="hidden md:block print:block overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-border bg-bg-elevated/70 text-[11px] uppercase tracking-wider text-text-secondary">
                    <th className="py-3 px-5 font-semibold">Month</th>
                    <th className="py-3 px-4 font-semibold text-right">Income</th>
                    <th className="py-3 px-4 font-semibold text-right">Expenses</th>
                    <th className="py-3 px-4 font-semibold text-right">Net Savings</th>
                    <th className="py-3 px-4 font-semibold text-right">Savings Rate</th>
                    <th className="py-3 px-5 font-semibold text-right">Entries</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-subtle">
                  {yearlyRows.map((row) => (
                    <tr key={row.month} className="hover:bg-bg-hover/60">
                      <td className="py-3 px-5 font-semibold text-text-primary">{row.month}</td>
                      <td className="py-3 px-4 text-right tabular-nums text-accent-green font-medium">
                        {formatCurrency(row.income, currency)}
                      </td>
                      <td className="py-3 px-4 text-right tabular-nums text-accent-danger font-medium">
                        {formatCurrency(row.expense, currency)}
                      </td>
                      <td
                        className={`py-3 px-4 text-right tabular-nums font-bold ${
                          row.net >= 0 ? 'text-text-primary' : 'text-accent-danger'
                        }`}
                      >
                        {formatCurrency(row.net, currency)}
                      </td>
                      <td className="py-3 px-4 text-right tabular-nums text-text-secondary">
                        {row.income > 0 ? `${row.savingsRate.toFixed(1)}%` : '—'}
                      </td>
                      <td className="py-3 px-5 text-right tabular-nums text-text-secondary">
                        {row.count}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="md:hidden print:hidden divide-y divide-border-subtle">
              {yearlyRows.map((row) => (
                <div key={row.month} className="p-4 space-y-2 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-text-primary">{row.month}</span>
                    <span className="text-[11px] text-text-secondary tabular-nums">
                      {row.count} {row.count === 1 ? 'entry' : 'entries'} ·{' '}
                      {row.income > 0 ? `${row.savingsRate.toFixed(1)}% saved` : '—'}
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-2 tabular-nums">
                    <div>
                      <p className="text-[10px] uppercase tracking-wider text-text-secondary">Income</p>
                      <p className="font-semibold text-accent-green mt-0.5 truncate">
                        {formatCurrency(row.income, currency)}
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] uppercase tracking-wider text-text-secondary">Expenses</p>
                      <p className="font-semibold text-accent-danger mt-0.5 truncate">
                        {formatCurrency(row.expense, currency)}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-[10px] uppercase tracking-wider text-text-secondary">Net</p>
                      <p
                        className={`font-bold mt-0.5 truncate ${
                          row.net >= 0 ? 'text-text-primary' : 'text-accent-danger'
                        }`}
                      >
                        {formatCurrency(row.net, currency)}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : scope === 'full_ledger' ? (
        <div className="bank-card overflow-hidden">
          <div className="px-5 py-4 border-b border-border flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-text-primary">Complete Transaction Ledger</h3>
              <p className="text-xs text-text-secondary">
                All {transactions.length} verified records ready for CSV export
              </p>
            </div>
            <button
              type="button"
              onClick={() => exportTransactionsCsv(transactions, 'spendly-full-ledger')}
              className="text-xs font-semibold text-accent-green hover:underline inline-flex items-center gap-1"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export All ({transactions.length})</span>
            </button>
          </div>
          <div className="hidden md:block print:block overflow-x-auto max-h-[520px]">
            <table className="w-full text-left text-xs">
              <thead className="sticky top-0 bg-bg-elevated border-b border-border text-[11px] uppercase tracking-wider text-text-secondary">
                <tr>
                  <th className="py-3 px-5 font-semibold">Date</th>
                  <th className="py-3 px-4 font-semibold">Title</th>
                  <th className="py-3 px-4 font-semibold">Type</th>
                  <th className="py-3 px-4 font-semibold">Category</th>
                  <th className="py-3 px-4 font-semibold">Method</th>
                  <th className="py-3 px-5 font-semibold text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-subtle">
                {transactions.map((tx) => (
                  <tr key={tx.id} className="hover:bg-bg-hover/60">
                    <td className="py-3 px-5 whitespace-nowrap text-text-secondary">
                      {formatDisplayDate(tx.date, dateFormat)}
                    </td>
                    <td className="py-3 px-4 font-semibold text-text-primary">{tx.title}</td>
                    <td className="py-3 px-4 capitalize text-text-secondary">{tx.type}</td>
                    <td className="py-3 px-4 text-text-primary">{tx.category}</td>
                    <td className="py-3 px-4 text-text-secondary">{tx.payment_method}</td>
                    <td
                      className={`py-3 px-5 text-right tabular-nums font-bold ${
                        tx.type === 'income' ? 'text-accent-green' : 'text-accent-danger'
                      }`}
                    >
                      {formatCurrency(tx.amount, currency)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="md:hidden print:hidden divide-y divide-border-subtle max-h-[520px] overflow-y-auto">
            {transactions.map((tx) => (
              <div key={tx.id} className="p-4 flex items-start justify-between gap-3 text-xs">
                <div className="min-w-0 space-y-0.5">
                  <p className="font-semibold text-text-primary truncate">{tx.title}</p>
                  <p className="text-[11px] text-text-secondary">
                    {formatDisplayDate(tx.date, dateFormat)} · {tx.category} · {tx.payment_method}
                  </p>
                </div>
                <span
                  className={`font-bold tabular-nums shrink-0 ${
                    tx.type === 'income' ? 'text-accent-green' : 'text-accent-danger'
                  }`}
                >
                  {formatCurrency(tx.amount, currency)}
                </span>
              </div>
            ))}
          </div>
        </div>
      ) : (
        /* Monthly Income or Monthly Expense Report */
        <div className="space-y-5">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-5 bank-card p-5 space-y-4 min-w-0">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold text-text-primary">
                    {scope === 'monthly_income' ? 'Monthly Income' : 'Monthly Expense'} Summary
                  </h3>
                  <p className="text-xs text-text-secondary">
                    {formatMonthYear(selectedMonth, selectedYear)}
                  </p>
                </div>
                {scope === 'monthly_income' ? (
                  <TrendingUp className="w-5 h-5 text-accent-green" />
                ) : (
                  <TrendingDown className="w-5 h-5 text-accent-danger" />
                )}
              </div>

              <div className="text-3xl font-extrabold tabular-nums text-text-primary">
                {formatCurrency(
                  activeMonthlyList.reduce((sum, tx) => sum + tx.amount, 0),
                  currency
                )}
              </div>

              <div className="space-y-2.5 pt-2 border-t border-border-subtle">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-text-secondary">
                  Category Breakdown
                </p>
                {activeCategoryBreakdown.length === 0 ? (
                  <p className="text-xs text-text-secondary py-4">
                    No records in {formatMonthYear(selectedMonth, selectedYear)}.
                  </p>
                ) : (
                  activeCategoryBreakdown.map((item) => (
                    <div key={item.category} className="flex items-center justify-between text-xs">
                      <span className="font-medium text-text-primary">
                        {item.category}{' '}
                        <span className="text-text-secondary">({item.count})</span>
                      </span>
                      <span className="tabular-nums font-semibold text-text-primary">
                        {formatCurrency(item.amount, currency)} ({item.percentage.toFixed(1)}%)
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="lg:col-span-7 bank-card overflow-hidden min-w-0">
              <div className="px-5 py-4 border-b border-border flex items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-text-primary">
                  Line Items ({activeMonthlyList.length})
                </h3>
                <button
                  type="button"
                  onClick={handlePrimaryExport}
                  className="text-xs font-semibold text-accent-green hover:underline inline-flex items-center gap-1 shrink-0"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Export CSV</span>
                </button>
              </div>
              {activeMonthlyList.length === 0 ? (
                <div className="p-8 text-center text-xs text-text-secondary">
                  No entries for {formatMonthYear(selectedMonth, selectedYear)}.
                </div>
              ) : (
                <>
                  <div className="hidden md:block print:block overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="border-b border-border bg-bg-elevated/70 text-[11px] uppercase tracking-wider text-text-secondary">
                          <th className="py-3 px-5 font-semibold">Date</th>
                          <th className="py-3 px-4 font-semibold">Title</th>
                          <th className="py-3 px-4 font-semibold">Category</th>
                          <th className="py-3 px-4 font-semibold">Method</th>
                          <th className="py-3 px-5 font-semibold text-right">Amount</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border-subtle">
                        {activeMonthlyList.map((tx) => (
                          <tr key={tx.id} className="hover:bg-bg-hover/60">
                            <td className="py-3 px-5 whitespace-nowrap text-text-secondary">
                              {formatDisplayDate(tx.date, dateFormat)}
                            </td>
                            <td className="py-3 px-4 font-semibold text-text-primary">{tx.title}</td>
                            <td className="py-3 px-4 text-text-primary">{tx.category}</td>
                            <td className="py-3 px-4 text-text-secondary">{tx.payment_method}</td>
                            <td
                              className={`py-3 px-5 text-right tabular-nums font-bold ${
                                tx.type === 'income' ? 'text-accent-green' : 'text-accent-danger'
                              }`}
                            >
                              {formatCurrency(tx.amount, currency)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  <div className="md:hidden print:hidden divide-y divide-border-subtle">
                    {activeMonthlyList.map((tx) => (
                      <div key={tx.id} className="p-4 flex items-start justify-between gap-3 text-xs">
                        <div className="min-w-0 space-y-0.5">
                          <p className="font-semibold text-text-primary truncate">{tx.title}</p>
                          <p className="text-[11px] text-text-secondary">
                            {formatDisplayDate(tx.date, dateFormat)} · {tx.category} ·{' '}
                            {tx.payment_method}
                          </p>
                        </div>
                        <span
                          className={`font-bold tabular-nums shrink-0 ${
                            tx.type === 'income' ? 'text-accent-green' : 'text-accent-danger'
                          }`}
                        >
                          {formatCurrency(tx.amount, currency)}
                        </span>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
