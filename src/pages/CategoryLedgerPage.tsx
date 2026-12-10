import React, { useMemo, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Edit3,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { BankChartTooltip } from '@/components/charts/BankChartTooltip';
import { TransactionModal } from '@/components/modals/TransactionModal';
import { AnimatedCounter } from '@/components/ui/AnimatedCounter';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { EmptyState } from '@/components/ui/EmptyState';
import { useFinance } from '@/context/FinanceContext';
import { useTheme } from '@/context/ThemeContext';
import { useToast } from '@/context/ToastContext';
import {
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  type Transaction,
  type TransactionType,
} from '@/types';
import { getCategoryMeta } from '@/utils/categories';
import { getErrorMessage } from '@/utils/errors';
import { formatCurrency, formatDisplayDate } from '@/utils/format';

interface CategoryLedgerPageProps {
  mode: TransactionType;
}

export const CategoryLedgerPage: React.FC<CategoryLedgerPageProps> = ({ mode }) => {
  const { transactions, currency, dateFormat, removeTransaction } = useFinance();
  const { theme, chartPalette } = useTheme();
  const { showToast } = useToast();

  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);
  const [deletingTx, setDeletingTx] = useState<Transaction | null>(null);
  const [deletingBusy, setDeletingBusy] = useState(false);

  const isIncome = mode === 'income';
  const categories = isIncome ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;

  const typedTransactions = useMemo(
    () =>
      transactions
        .filter((tx) => tx.type === mode)
        .sort((a, b) => b.date.localeCompare(a.date)),
    [transactions, mode]
  );

  const categorySummaries = useMemo(() => {
    const total = typedTransactions.reduce((sum, tx) => sum + tx.amount, 0);
    return categories.map((cat) => {
      const matches = typedTransactions.filter((tx) => tx.category === cat);
      const amount = matches.reduce((sum, tx) => sum + tx.amount, 0);
      return {
        category: cat,
        amount,
        count: matches.length,
        percentage: total > 0 ? (amount / total) * 100 : 0,
      };
    });
  }, [typedTransactions, categories]);

  const totalAmount = useMemo(
    () => typedTransactions.reduce((sum, tx) => sum + tx.amount, 0),
    [typedTransactions]
  );

  const currentMonthTotal = useMemo(() => {
    const now = new Date();
    const prefix = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    return typedTransactions
      .filter((tx) => tx.date.startsWith(prefix))
      .reduce((sum, tx) => sum + tx.amount, 0);
  }, [typedTransactions]);

  const topCategory = useMemo(() => {
    const sorted = [...categorySummaries].sort((a, b) => b.amount - a.amount);
    return sorted[0];
  }, [categorySummaries]);

  const filteredRecords = useMemo(() => {
    const q = search.trim().toLowerCase();
    return typedTransactions.filter((tx) => {
      if (selectedCategory !== 'all' && tx.category !== selectedCategory) return false;
      if (q) {
        const hay = `${tx.title} ${tx.category} ${tx.payment_method} ${tx.notes}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [typedTransactions, selectedCategory, search]);

  const handleConfirmDelete = async () => {
    if (!deletingTx) return;
    setDeletingBusy(true);
    try {
      await removeTransaction(deletingTx.id);
      showToast({
        title: `${isIncome ? 'Income' : 'Expense'} deleted`,
        description: `${deletingTx.title} removed.`,
        variant: 'info',
      });
      setDeletingTx(null);
    } catch (err) {
      showToast({
        title: 'Delete failed',
        description: getErrorMessage(err, 'Unable to delete record.'),
        variant: 'error',
      });
    } finally {
      setDeletingBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-text-primary">
            {isIncome ? 'Income Streams & History' : 'Expense Categories & History'}
          </h2>
          <p className="text-xs text-text-secondary">
            {isIncome
              ? 'Analyze salary, freelancing, business, and investment credits'
              : 'Monitor spending across every lifestyle and utility category'}
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setEditingTx(null);
            setModalOpen(true);
          }}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-accent-green text-accent-green-fg text-sm font-semibold hover:opacity-90 transition-opacity"
        >
          <Plus className="w-4 h-4" />
          <span>{isIncome ? 'Add Income' : 'Add Expense'}</span>
        </button>
      </div>

      {/* Top Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bank-card p-5 space-y-1.5">
          <span className="text-xs font-semibold text-text-secondary">
            Total Recorded {isIncome ? 'Income' : 'Expenses'}
          </span>
          <div
            className={`text-2xl font-bold ${
              isIncome ? 'text-accent-green' : 'text-accent-danger'
            }`}
          >
            <AnimatedCounter value={totalAmount} formatter={(v) => formatCurrency(v, currency)} />
          </div>
          <p className="text-xs text-text-secondary">
            Across {typedTransactions.length} historical entries
          </p>
        </div>

        <div className="bank-card p-5 space-y-1.5">
          <span className="text-xs font-semibold text-text-secondary">This Month</span>
          <div className="text-2xl font-bold text-text-primary">
            <AnimatedCounter
              value={currentMonthTotal}
              formatter={(v) => formatCurrency(v, currency)}
            />
          </div>
          <p className="text-xs text-text-secondary">Current billing month total</p>
        </div>

        <div className="bank-card p-5 space-y-1.5">
          <span className="text-xs font-semibold text-text-secondary">
            Primary {isIncome ? 'Source' : 'Category'}
          </span>
          <div className="text-2xl font-bold text-text-primary truncate">
            {topCategory && topCategory.amount > 0 ? topCategory.category : '—'}
          </div>
          <p className="text-xs text-text-secondary tabular-nums">
            {topCategory && topCategory.amount > 0
              ? `${formatCurrency(topCategory.amount, currency)} (${topCategory.percentage.toFixed(
                  1
                )}%)`
              : 'No data yet'}
          </p>
        </div>
      </div>

      {/* Category Breakdown Grid + Bar Chart */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <div className="xl:col-span-7 bank-card p-5 sm:p-6 min-w-0">
          <div className="flex items-center justify-between gap-2 mb-4">
            <div>
              <h3 className="text-sm font-bold text-text-primary">Category-wise Summary</h3>
              <p className="text-xs text-text-secondary">
                Click any category card below to filter historical records
              </p>
            </div>
            {selectedCategory !== 'all' && (
              <button
                type="button"
                onClick={() => setSelectedCategory('all')}
                className="text-xs font-semibold text-accent-green hover:underline"
              >
                Show All
              </button>
            )}
          </div>

          <div className="grid grid-cols-2 md:grid-cols-3 gap-2.5 sm:gap-3">
            {categorySummaries.map((item) => {
              const meta = getCategoryMeta(item.category, theme);
              const Icon = meta.icon;
              const active = selectedCategory === item.category;

              return (
                <button
                  key={item.category}
                  type="button"
                  onClick={() =>
                    setSelectedCategory((prev) =>
                      prev === item.category ? 'all' : item.category
                    )
                  }
                  className={`p-3 sm:p-3.5 rounded-xl border text-left transition-all min-w-0 ${
                    active
                      ? 'bg-accent-green-soft border-accent-green'
                      : 'bg-bg-elevated border-border hover:border-border-strong'
                  }`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <div
                      className="w-8 h-8 rounded-lg bg-bg-card border border-border flex items-center justify-center"
                      style={{ color: meta.color }}
                    >
                      <Icon className="w-4 h-4" />
                    </div>
                    <span className="text-[11px] font-semibold tabular-nums text-text-secondary">
                      {item.percentage.toFixed(0)}%
                    </span>
                  </div>
                  <p className="text-xs font-bold text-text-primary truncate">{item.category}</p>
                  <p className="text-xs sm:text-sm font-bold tabular-nums text-text-primary mt-0.5 truncate">
                    {formatCurrency(item.amount, currency)}
                  </p>
                  <p className="text-[11px] text-text-secondary mt-0.5">
                    {item.count} {item.count === 1 ? 'record' : 'records'}
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        <div className="xl:col-span-5 bank-card p-5 sm:p-6 flex flex-col min-w-0">
          <div className="mb-4">
            <h3 className="text-sm font-bold text-text-primary">Distribution by Category</h3>
            <p className="text-xs text-text-secondary">Visual magnitude comparison</p>
          </div>
          <div className="flex-1 min-h-[240px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={categorySummaries.filter((c) => c.amount > 0)}
                layout="vertical"
                margin={{ top: 4, right: 16, left: 8, bottom: 4 }}
              >
                <CartesianGrid stroke={chartPalette.grid} strokeDasharray="3 3" horizontal={false} />
                <XAxis
                  type="number"
                  tick={{ fill: chartPalette.axis, fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) => formatCurrency(Number(v), currency, { compact: true })}
                />
                <YAxis
                  type="category"
                  dataKey="category"
                  width={95}
                  tick={{ fill: chartPalette.axis, fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip content={<BankChartTooltip currency={currency} />} />
                <Bar dataKey="amount" name="Amount" radius={[0, 6, 6, 0]} maxBarSize={20}>
                  {categorySummaries
                    .filter((c) => c.amount > 0)
                    .map((entry, idx) => (
                      <Cell
                        key={entry.category}
                        fill={
                          getCategoryMeta(entry.category, theme).color ||
                          chartPalette.series[idx % chartPalette.series.length]
                        }
                      />
                    ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Historical Records */}
      <div className="bank-card p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-text-primary">
              Historical {isIncome ? 'Income' : 'Expense'} Records
              {selectedCategory !== 'all' ? ` · ${selectedCategory}` : ''}
            </h3>
            <p className="text-xs text-text-secondary">
              {filteredRecords.length} matching entries
            </p>
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-text-muted absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={`Search ${mode} history...`}
              className="bank-input w-full pl-9 pr-3 py-2 text-xs sm:text-sm"
            />
          </div>
        </div>

        {filteredRecords.length === 0 ? (
          <EmptyState
            icon={isIncome ? ArrowDownLeft : ArrowUpRight}
            title={`No ${mode} records found`}
            description={`Start recording your ${mode} entries to build category trends and financial history.`}
            actionLabel={isIncome ? 'Add Income' : 'Add Expense'}
            onAction={() => {
              setEditingTx(null);
              setModalOpen(true);
            }}
          />
        ) : (
          <div className="divide-y divide-border-subtle">
            {filteredRecords.map((tx) => {
              const meta = getCategoryMeta(tx.category, theme);
              const Icon = meta.icon;
              return (
                <div
                  key={tx.id}
                  className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className="w-9 h-9 rounded-xl bg-bg-elevated border border-border flex items-center justify-center shrink-0"
                      style={{ color: meta.color }}
                    >
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-text-primary truncate">{tx.title}</p>
                      <div className="flex flex-wrap items-center gap-2 text-xs text-text-secondary">
                        <span>{tx.category}</span>
                        <span>•</span>
                        <span>{formatDisplayDate(tx.date, dateFormat)}</span>
                        <span>•</span>
                        <span>{tx.payment_method}</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-3">
                    <span
                      className={`text-sm font-bold tabular-nums ${
                        isIncome ? 'text-accent-green' : 'text-accent-danger'
                      }`}
                    >
                      {formatCurrency(tx.amount, currency)}
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingTx(tx);
                          setModalOpen(true);
                        }}
                        aria-label={`Edit ${tx.title}`}
                        className="p-1.5 rounded-lg text-text-secondary hover:text-text-primary hover:bg-bg-elevated transition-colors"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeletingTx(tx)}
                        aria-label={`Delete ${tx.title}`}
                        className="p-1.5 rounded-lg text-text-secondary hover:text-accent-danger hover:bg-accent-danger-soft transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <TransactionModal
        isOpen={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditingTx(null);
        }}
        defaultType={mode}
        editingTransaction={editingTx}
      />

      <ConfirmDialog
        isOpen={Boolean(deletingTx)}
        onClose={() => setDeletingTx(null)}
        onConfirm={handleConfirmDelete}
        title={`Delete ${isIncome ? 'Income' : 'Expense'}`}
        description={`Remove "${deletingTx?.title}" from your financial records?`}
        confirmLabel="Delete"
        loading={deletingBusy}
      />
    </div>
  );
};
