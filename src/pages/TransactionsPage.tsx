import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpDown,
  ArrowUpRight,
  Edit3,
  Filter,
  ListOrdered,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { TransactionModal } from '@/components/modals/TransactionModal';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { EmptyState } from '@/components/ui/EmptyState';
import { TableSkeleton } from '@/components/ui/Skeleton';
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

type SortMode = 'date_desc' | 'date_asc' | 'amount_desc' | 'amount_asc';

export const TransactionsPage: React.FC = () => {
  const {
    transactions,
    currency,
    dateFormat,
    loading,
    globalSearch,
    setGlobalSearch,
    removeTransaction,
  } = useFinance();
  const { theme } = useTheme();
  const { showToast } = useToast();

  const [search, setSearch] = useState(globalSearch);
  const [typeFilter, setTypeFilter] = useState<'all' | TransactionType>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [sortBy, setSortBy] = useState<SortMode>('date_desc');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);
  const [deletingTx, setDeletingTx] = useState<Transaction | null>(null);
  const [deletingBusy, setDeletingBusy] = useState(false);

  useEffect(() => {
    setSearch(globalSearch);
  }, [globalSearch]);

  const availableCategories = useMemo(() => {
    if (typeFilter === 'income') return [...INCOME_CATEGORIES];
    if (typeFilter === 'expense') return [...EXPENSE_CATEGORIES];
    return Array.from(new Set([...INCOME_CATEGORIES, ...EXPENSE_CATEGORIES]));
  }, [typeFilter]);

  const filteredTransactions = useMemo(() => {
    const q = search.trim().toLowerCase();

    return transactions
      .filter((tx) => {
        if (typeFilter !== 'all' && tx.type !== typeFilter) return false;
        if (categoryFilter !== 'all' && tx.category !== categoryFilter) return false;
        if (dateFrom && tx.date < dateFrom) return false;
        if (dateTo && tx.date > dateTo) return false;
        if (q) {
          const hay = `${tx.title} ${tx.category} ${tx.payment_method} ${tx.notes}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'date_asc') return a.date.localeCompare(b.date);
        if (sortBy === 'amount_desc') return b.amount - a.amount;
        if (sortBy === 'amount_asc') return a.amount - b.amount;
        return b.date.localeCompare(a.date) || b.created_at.localeCompare(a.created_at);
      });
  }, [transactions, search, typeFilter, categoryFilter, dateFrom, dateTo, sortBy]);

  const filteredSummary = useMemo(() => {
    let income = 0;
    let expense = 0;
    for (const tx of filteredTransactions) {
      if (tx.type === 'income') income += tx.amount;
      else expense += tx.amount;
    }
    return {
      count: filteredTransactions.length,
      income,
      expense,
      net: income - expense,
    };
  }, [filteredTransactions]);

  const clearFilters = () => {
    setSearch('');
    setGlobalSearch('');
    setTypeFilter('all');
    setCategoryFilter('all');
    setDateFrom('');
    setDateTo('');
    setSortBy('date_desc');
  };

  const hasActiveFilters =
    Boolean(search) ||
    typeFilter !== 'all' ||
    categoryFilter !== 'all' ||
    Boolean(dateFrom) ||
    Boolean(dateTo);

  const handleConfirmDelete = async () => {
    if (!deletingTx) return;
    setDeletingBusy(true);
    try {
      await removeTransaction(deletingTx.id);
      showToast({
        title: 'Transaction deleted',
        description: `${deletingTx.title} removed from your ledger.`,
        variant: 'info',
      });
      setDeletingTx(null);
    } catch (err) {
      showToast({
        title: 'Delete failed',
        description: getErrorMessage(err, 'Unable to delete transaction.'),
        variant: 'error',
      });
    } finally {
      setDeletingBusy(false);
    }
  };

  if (loading && transactions.length === 0) {
    return <TableSkeleton rows={8} />;
  }

  return (
    <div className="space-y-5">
      {/* Header + Add CTA */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-text-primary">Transaction Ledger</h2>
          <p className="text-xs text-text-secondary">
            Search, filter, sort, and manage every credit and debit entry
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
          <span>Add Transaction</span>
        </button>
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-3.5">
        <div className="bank-card p-3.5 sm:p-4 min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-text-secondary">
            Matching Entries
          </p>
          <p className="text-base sm:text-xl font-bold text-text-primary mt-1 tabular-nums truncate">
            {filteredSummary.count}
          </p>
        </div>
        <div className="bank-card p-3.5 sm:p-4 min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-text-secondary">
            Filtered Income
          </p>
          <p className="text-base sm:text-xl font-bold text-accent-green mt-1 tabular-nums truncate">
            {formatCurrency(filteredSummary.income, currency)}
          </p>
        </div>
        <div className="bank-card p-3.5 sm:p-4 min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-text-secondary">
            Filtered Expenses
          </p>
          <p className="text-base sm:text-xl font-bold text-accent-danger mt-1 tabular-nums truncate">
            {formatCurrency(filteredSummary.expense, currency)}
          </p>
        </div>
        <div className="bank-card p-3.5 sm:p-4 min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-text-secondary">
            Net Flow
          </p>
          <p
            className={`text-base sm:text-xl font-bold mt-1 tabular-nums truncate ${
              filteredSummary.net >= 0 ? 'text-text-primary' : 'text-accent-danger'
            }`}
          >
            {formatCurrency(filteredSummary.net, currency, { showSign: true })}
          </p>
        </div>
      </div>

      {/* Filters Toolbar */}
      <div className="bank-card p-4 space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-12 gap-3">
          {/* Search */}
          <div className="xl:col-span-4 relative">
            <Search className="w-4 h-4 text-text-muted absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setGlobalSearch(e.target.value);
              }}
              placeholder="Search title, category, method, notes..."
              aria-label="Filter transactions by keyword"
              className="bank-input w-full pl-9 pr-3 py-2 text-sm"
            />
          </div>

          {/* Type Filter */}
          <div className="xl:col-span-2">
            <select
              value={typeFilter}
              onChange={(e) => {
                const next = e.target.value as 'all' | TransactionType;
                setTypeFilter(next);
                setCategoryFilter('all');
              }}
              aria-label="Filter by transaction type"
              className="bank-input w-full px-3 py-2 text-sm"
            >
              <option value="all">All Types</option>
              <option value="income">Income Only</option>
              <option value="expense">Expenses Only</option>
            </select>
          </div>

          {/* Category Filter */}
          <div className="xl:col-span-2">
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              aria-label="Filter by category"
              className="bank-input w-full px-3 py-2 text-sm"
            >
              <option value="all">All Categories</option>
              {availableCategories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          {/* Sort */}
          <div className="xl:col-span-2 relative">
            <ArrowUpDown className="w-3.5 h-3.5 text-text-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortMode)}
              aria-label="Sort transactions"
              className="bank-input w-full pl-8 pr-3 py-2 text-sm"
            >
              <option value="date_desc">Newest First</option>
              <option value="date_asc">Oldest First</option>
              <option value="amount_desc">Highest Amount</option>
              <option value="amount_asc">Lowest Amount</option>
            </select>
          </div>

          {/* Clear */}
          <div className="xl:col-span-2 flex items-center justify-end">
            {hasActiveFilters ? (
              <button
                type="button"
                onClick={clearFilters}
                className="w-full xl:w-auto inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-border bg-bg-elevated hover:bg-bg-hover text-xs font-semibold text-text-primary transition-colors"
              >
                <X className="w-3.5 h-3.5" />
                <span>Clear Filters</span>
              </button>
            ) : (
              <span className="hidden xl:inline-flex items-center gap-1.5 text-xs text-text-secondary">
                <Filter className="w-3.5 h-3.5" />
                <span>Live filtering</span>
              </span>
            )}
          </div>
        </div>

        {/* Date Range Row */}
        <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center justify-between gap-3 pt-2 border-t border-border-subtle">
          <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2.5 sm:gap-3 w-full sm:w-auto">
            <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-2 min-w-0">
              <label htmlFor="tx-from" className="text-xs font-medium text-text-secondary">
                From
              </label>
              <input
                id="tx-from"
                type="date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                className="bank-input w-full sm:w-auto px-2.5 py-1.5 text-xs"
              />
            </div>
            <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-2 min-w-0">
              <label htmlFor="tx-to" className="text-xs font-medium text-text-secondary">
                To
              </label>
              <input
                id="tx-to"
                type="date"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                className="bank-input w-full sm:w-auto px-2.5 py-1.5 text-xs"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                const now = new Date();
                const first = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01`;
                const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
                const last = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(lastDay).padStart(2, '0')}`;
                setDateFrom(first);
                setDateTo(last);
              }}
              className="px-2.5 py-1 rounded-lg text-[11px] font-semibold border border-border bg-bg-elevated hover:bg-bg-hover text-text-secondary hover:text-text-primary transition-colors"
            >
              This Month
            </button>
            <button
              type="button"
              onClick={() => {
                const end = new Date();
                const start = new Date();
                start.setDate(start.getDate() - 29);
                setDateFrom(start.toISOString().slice(0, 10));
                setDateTo(end.toISOString().slice(0, 10));
              }}
              className="px-2.5 py-1 rounded-lg text-[11px] font-semibold border border-border bg-bg-elevated hover:bg-bg-hover text-text-secondary hover:text-text-primary transition-colors"
            >
              Last 30 Days
            </button>
            {(dateFrom || dateTo) && (
              <button
                type="button"
                onClick={() => {
                  setDateFrom('');
                  setDateTo('');
                }}
                className="px-2.5 py-1 rounded-lg text-[11px] font-semibold border border-border bg-bg-elevated hover:bg-bg-hover text-text-secondary hover:text-text-primary transition-colors"
              >
                All Dates
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Results */}
      {filteredTransactions.length === 0 ? (
        <EmptyState
          icon={ListOrdered}
          title={hasActiveFilters ? 'No matching transactions' : 'No transactions recorded yet'}
          description={
            hasActiveFilters
              ? 'Try adjusting your search keywords, category, or date range filters.'
              : 'Record your first income or expense to begin tracking your financial ledger.'
          }
          actionLabel={hasActiveFilters ? 'Reset Filters' : 'Add Transaction'}
          onAction={() => {
            if (hasActiveFilters) {
              clearFilters();
            } else {
              setEditingTx(null);
              setModalOpen(true);
            }
          }}
        />
      ) : (
        <>
          {/* Desktop Table View */}
          <div className="hidden md:block bank-card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-border bg-bg-elevated/70 text-[11px] uppercase tracking-wider text-text-secondary">
                    <th className="py-3.5 px-5 font-semibold">Transaction</th>
                    <th className="py-3.5 px-4 font-semibold">Category</th>
                    <th className="py-3.5 px-4 font-semibold">Date</th>
                    <th className="py-3.5 px-4 font-semibold">Payment Method</th>
                    <th className="py-3.5 px-4 font-semibold text-right">Amount</th>
                    <th className="py-3.5 px-5 font-semibold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-subtle">
                  {filteredTransactions.map((tx) => {
                    const meta = getCategoryMeta(tx.category, theme);
                    const Icon = meta.icon;
                    const isIncome = tx.type === 'income';
                    return (
                      <tr key={tx.id} className="hover:bg-bg-hover/60 transition-colors">
                        <td className="py-3.5 px-5">
                          <div className="flex items-center gap-3">
                            <div
                              className="w-9 h-9 rounded-xl border border-border flex items-center justify-center shrink-0"
                              style={{ backgroundColor: 'var(--bg-elevated)', color: meta.color }}
                            >
                              <Icon className="w-4 h-4" />
                            </div>
                            <div className="min-w-0">
                              <p className="font-semibold text-text-primary truncate max-w-[260px]">
                                {tx.title}
                              </p>
                              {tx.notes && (
                                <p className="text-xs text-text-secondary truncate max-w-[260px]">
                                  {tx.notes}
                                </p>
                              )}
                            </div>
                          </div>
                        </td>
                        <td className="py-3.5 px-4">
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium bg-bg-elevated border border-border text-text-primary">
                            {tx.category}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-xs text-text-secondary whitespace-nowrap">
                          {formatDisplayDate(tx.date, dateFormat)}
                        </td>
                        <td className="py-3.5 px-4 text-xs text-text-secondary whitespace-nowrap">
                          {tx.payment_method}
                        </td>
                        <td className="py-3.5 px-4 text-right whitespace-nowrap">
                          <span
                            className={`inline-flex items-center gap-1 font-bold tabular-nums ${
                              isIncome ? 'text-accent-green' : 'text-accent-danger'
                            }`}
                          >
                            {isIncome ? (
                              <ArrowDownLeft className="w-3.5 h-3.5" />
                            ) : (
                              <ArrowUpRight className="w-3.5 h-3.5" />
                            )}
                            {formatCurrency(tx.amount, currency, { showSign: true })}
                          </span>
                        </td>
                        <td className="py-3.5 px-5 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingTx(tx);
                                setModalOpen(true);
                              }}
                              aria-label={`Edit ${tx.title}`}
                              className="p-2 rounded-lg text-text-secondary hover:text-text-primary hover:bg-bg-elevated transition-colors"
                            >
                              <Edit3 className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeletingTx(tx)}
                              aria-label={`Delete ${tx.title}`}
                              className="p-2 rounded-lg text-text-secondary hover:text-accent-danger hover:bg-accent-danger-soft transition-colors"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Dedicated Mobile Card Layout */}
          <div className="md:hidden space-y-3">
            {filteredTransactions.map((tx) => {
              const meta = getCategoryMeta(tx.category, theme);
              const Icon = meta.icon;
              const isIncome = tx.type === 'income';
              return (
                <div key={tx.id} className="bank-card p-4 space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className="w-9 h-9 rounded-xl border border-border flex items-center justify-center shrink-0"
                        style={{ backgroundColor: 'var(--bg-elevated)', color: meta.color }}
                      >
                        <Icon className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-text-primary truncate">{tx.title}</p>
                        <p className="text-xs text-text-secondary">
                          {tx.category} • {formatDisplayDate(tx.date, dateFormat)}
                        </p>
                      </div>
                    </div>

                    <span
                      className={`text-sm font-bold tabular-nums shrink-0 ${
                        isIncome ? 'text-accent-green' : 'text-accent-danger'
                      }`}
                    >
                      {formatCurrency(isIncome ? tx.amount : -tx.amount, currency, {
                        showSign: true,
                      })}
                    </span>
                  </div>

                  {tx.notes && (
                    <p className="text-xs text-text-secondary bg-bg-elevated px-3 py-2 rounded-lg border border-border-subtle">
                      {tx.notes}
                    </p>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-border-subtle">
                    <span className="text-[11px] font-medium px-2 py-0.5 rounded bg-bg-elevated border border-border text-text-secondary">
                      {tx.payment_method}
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingTx(tx);
                          setModalOpen(true);
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold border border-border bg-bg-elevated text-text-primary"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        <span>Edit</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeletingTx(tx)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold bg-accent-danger-soft text-accent-danger"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Delete</span>
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}

      <TransactionModal
        isOpen={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditingTx(null);
        }}
        editingTransaction={editingTx}
      />

      <ConfirmDialog
        isOpen={Boolean(deletingTx)}
        onClose={() => setDeletingTx(null)}
        onConfirm={handleConfirmDelete}
        title="Delete Transaction"
        description={`Are you sure you want to permanently remove "${deletingTx?.title}"? This updates your available balance immediately.`}
        confirmLabel="Delete"
        loading={deletingBusy}
      />
    </div>
  );
};
