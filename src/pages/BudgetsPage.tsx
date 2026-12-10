import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Edit3,
  History,
  Plus,
  Trash2,
  Wallet,
} from 'lucide-react';
import { BudgetModal } from '@/components/modals/BudgetModal';
import { AnimatedCounter } from '@/components/ui/AnimatedCounter';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { EmptyState } from '@/components/ui/EmptyState';
import { useFinance } from '@/context/FinanceContext';
import { useTheme } from '@/context/ThemeContext';
import { useToast } from '@/context/ToastContext';
import type { Budget } from '@/types';
import { getCategoryMeta } from '@/utils/categories';
import { getErrorMessage } from '@/utils/errors';
import { computeBudgetSpend } from '@/utils/finance';
import { formatCurrency, formatMonthYear } from '@/utils/format';

export const BudgetsPage: React.FC = () => {
  const { budgets, transactions, currency, removeBudget } = useFinance();
  const { theme } = useTheme();
  const { showToast } = useToast();

  const now = new Date();
  const [selectedMonth, setSelectedMonth] = useState<number>(now.getMonth() + 1);
  const [selectedYear, setSelectedYear] = useState<number>(now.getFullYear());
  const [modalOpen, setModalOpen] = useState(false);
  const [editingBudget, setEditingBudget] = useState<Budget | null>(null);
  const [deletingBudget, setDeletingBudget] = useState<Budget | null>(null);
  const [deletingBusy, setDeletingBusy] = useState(false);

  const shiftMonth = (delta: number) => {
    const d = new Date(selectedYear, selectedMonth - 1 + delta, 1);
    setSelectedMonth(d.getMonth() + 1);
    setSelectedYear(d.getFullYear());
  };

  const periodBudgets = useMemo(
    () =>
      budgets
        .filter((b) => b.month === selectedMonth && b.year === selectedYear)
        .map((budget) => ({
          budget,
          ...computeBudgetSpend(budget, transactions),
        }))
        .sort((a, b) => (a.budget.category === 'Overall' ? -1 : b.percentage - a.percentage)),
    [budgets, transactions, selectedMonth, selectedYear]
  );

  // Aggregate metrics for selected month
  const periodSummary = useMemo(() => {
    const overall = periodBudgets.find((item) => item.budget.category === 'Overall');
    const categoryItems = periodBudgets.filter((item) => item.budget.category !== 'Overall');

    const totalBudgeted = overall
      ? overall.budget.amount
      : categoryItems.reduce((sum, item) => sum + item.budget.amount, 0);

    const monthPrefix = `${selectedYear}-${String(selectedMonth).padStart(2, '0')}`;
    const totalSpent = overall
      ? overall.spent
      : transactions
          .filter((tx) => tx.type === 'expense' && tx.date.startsWith(monthPrefix))
          .reduce((sum, tx) => sum + tx.amount, 0);

    const warnings = periodBudgets.filter(
      (item) => item.status === 'warning' || item.status === 'exceeded'
    );

    return {
      totalBudgeted,
      totalSpent,
      remaining: totalBudgeted - totalSpent,
      warnings,
    };
  }, [periodBudgets, transactions, selectedMonth, selectedYear]);

  // Previous budgets review (months earlier than current month)
  const previousBudgets = useMemo(() => {
    const currentKey = selectedYear * 12 + selectedMonth;
    return budgets
      .filter((b) => b.year * 12 + b.month < currentKey)
      .map((budget) => ({
        budget,
        ...computeBudgetSpend(budget, transactions),
      }))
      .sort((a, b) => b.budget.year - a.budget.year || b.budget.month - a.budget.month);
  }, [budgets, transactions, selectedMonth, selectedYear]);

  const handleConfirmDelete = async () => {
    if (!deletingBudget) return;
    setDeletingBusy(true);
    try {
      await removeBudget(deletingBudget.id);
      showToast({
        title: 'Budget deleted',
        description: `${deletingBudget.category} allocation removed.`,
        variant: 'info',
      });
      setDeletingBudget(null);
    } catch (err) {
      showToast({
        title: 'Delete failed',
        description: getErrorMessage(err, 'Unable to delete budget.'),
        variant: 'error',
      });
    } finally {
      setDeletingBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header + Period Navigator */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-text-primary">Monthly & Category Budgets</h2>
          <p className="text-xs text-text-secondary">
            Real-time spending ceilings synchronized directly with your transaction ledger
          </p>
        </div>

        <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-3 w-full sm:w-auto">
          <div className="inline-flex items-center justify-between sm:justify-start rounded-xl border border-border bg-bg-card p-1 w-full sm:w-auto">
            <button
              type="button"
              onClick={() => shiftMonth(-1)}
              aria-label="Previous month"
              className="p-1.5 rounded-lg text-text-secondary hover:text-text-primary hover:bg-bg-hover"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="px-3 text-xs sm:text-sm font-semibold text-text-primary min-w-[140px] text-center">
              {formatMonthYear(selectedMonth, selectedYear)}
            </span>
            <button
              type="button"
              onClick={() => shiftMonth(1)}
              aria-label="Next month"
              className="p-1.5 rounded-lg text-text-secondary hover:text-text-primary hover:bg-bg-hover"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              setEditingBudget(null);
              setModalOpen(true);
            }}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-accent-green text-accent-green-fg text-sm font-semibold hover:opacity-90 transition-opacity w-full sm:w-auto"
          >
            <Plus className="w-4 h-4" />
            <span>Create Budget</span>
          </button>
        </div>
      </div>

      {/* Spending Warnings Banner */}
      {periodSummary.warnings.length > 0 && (
        <div className="p-4 rounded-2xl bg-accent-warning-soft border border-accent-warning/30 flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-accent-warning shrink-0 mt-0.5" />
          <div className="space-y-1 text-xs">
            <p className="font-bold text-text-primary">
              {periodSummary.warnings.length}{' '}
              {periodSummary.warnings.length === 1 ? 'budget requires' : 'budgets require'} attention
            </p>
            <p className="text-text-secondary leading-relaxed">
              {periodSummary.warnings
                .map(
                  (w) =>
                    `${w.budget.category} (${Math.round(w.percentage)}% used — ${
                      w.status === 'exceeded' ? 'exceeded' : 'nearing cap'
                    })`
                )
                .join(' · ')}
            </p>
          </div>
        </div>
      )}

      {/* Summary KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bank-card p-5 space-y-1.5">
          <span className="text-xs font-semibold text-text-secondary">Total Planned Ceiling</span>
          <div className="text-2xl font-bold text-text-primary">
            <AnimatedCounter
              value={periodSummary.totalBudgeted}
              formatter={(v) => formatCurrency(v, currency)}
            />
          </div>
          <p className="text-xs text-text-secondary">
            {periodBudgets.length} active {periodBudgets.length === 1 ? 'allocation' : 'allocations'}
          </p>
        </div>

        <div className="bank-card p-5 space-y-1.5">
          <span className="text-xs font-semibold text-text-secondary">Actual Spend</span>
          <div className="text-2xl font-bold text-accent-danger">
            <AnimatedCounter
              value={periodSummary.totalSpent}
              formatter={(v) => formatCurrency(v, currency)}
            />
          </div>
          <p className="text-xs text-text-secondary">
            Calculated from verified expenses
          </p>
        </div>

        <div className="bank-card p-5 space-y-1.5">
          <span className="text-xs font-semibold text-text-secondary">Remaining Headroom</span>
          <div
            className={`text-2xl font-bold ${
              periodSummary.remaining >= 0 ? 'text-accent-green' : 'text-accent-danger'
            }`}
          >
            <AnimatedCounter
              value={periodSummary.remaining}
              formatter={(v) => formatCurrency(v, currency)}
            />
          </div>
          <p className="text-xs text-text-secondary">
            {periodSummary.remaining >= 0 ? 'Available for this month' : 'Over monthly limit'}
          </p>
        </div>
      </div>

      {/* Budget Cards Grid */}
      {periodBudgets.length === 0 ? (
        <EmptyState
          icon={Wallet}
          title={`No budgets set for ${formatMonthYear(selectedMonth, selectedYear)}`}
          description="Set an overall monthly ceiling or granular category budgets to keep spending disciplined."
          actionLabel="Create Budget"
          onAction={() => {
            setEditingBudget(null);
            setModalOpen(true);
          }}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {periodBudgets.map(({ budget, spent, remaining, percentage, status }) => {
            const meta = getCategoryMeta(budget.category, theme);
            const Icon = meta.icon;
            const barClass =
              status === 'exceeded'
                ? 'bg-accent-danger'
                : status === 'warning'
                  ? 'bg-accent-warning'
                  : 'bg-accent-green';

            const badgeClass =
              status === 'exceeded'
                ? 'bg-accent-danger-soft text-accent-danger'
                : status === 'warning'
                  ? 'bg-accent-warning-soft text-accent-warning'
                  : 'bg-accent-green-soft text-accent-green';

            return (
              <div key={budget.id} className="bank-card p-5 flex flex-col justify-between gap-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div
                      className="w-10 h-10 rounded-xl bg-bg-elevated border border-border flex items-center justify-center shrink-0"
                      style={{ color: meta.color }}
                    >
                      <Icon className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-text-primary">
                        {budget.category === 'Overall' ? 'Overall Monthly Budget' : budget.category}
                      </h3>
                      <p className="text-xs text-text-secondary">
                        Limit: {formatCurrency(budget.amount, currency)}
                      </p>
                    </div>
                  </div>

                  <span className={`px-2 py-0.5 rounded-lg text-[11px] font-bold ${badgeClass}`}>
                    {Math.round(percentage)}%
                  </span>
                </div>

                <div className="space-y-2">
                  <div className="w-full h-2.5 rounded-full bg-bg-elevated overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${barClass}`}
                      style={{ width: `${Math.min(100, percentage)}%` }}
                    />
                  </div>

                  <div className="flex items-center justify-between text-xs tabular-nums">
                    <span className="text-text-secondary">
                      Spent:{' '}
                      <strong className="text-text-primary">
                        {formatCurrency(spent, currency)}
                      </strong>
                    </span>
                    <span
                      className={`font-semibold ${
                        remaining >= 0 ? 'text-accent-green' : 'text-accent-danger'
                      }`}
                    >
                      {remaining >= 0
                        ? `${formatCurrency(remaining, currency)} left`
                        : `Over by ${formatCurrency(Math.abs(remaining), currency)}`}
                    </span>
                  </div>
                </div>

                <div className="pt-3 border-t border-border-subtle flex items-center justify-between gap-2">
                  <span className="text-[11px] text-text-secondary truncate">
                    {budget.notes || 'Tracked automatically'}
                  </span>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingBudget(budget);
                        setModalOpen(true);
                      }}
                      aria-label={`Edit ${budget.category} budget`}
                      className="p-1.5 rounded-lg text-text-secondary hover:text-text-primary hover:bg-bg-elevated transition-colors"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeletingBudget(budget)}
                      aria-label={`Delete ${budget.category} budget`}
                      className="p-1.5 rounded-lg text-text-secondary hover:text-accent-danger hover:bg-accent-danger-soft transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Historical / Previous Budgets Review */}
      <section className="bank-card p-5 sm:p-6 space-y-4">
        <div className="flex items-center gap-2.5">
          <History className="w-4 h-4 text-accent-blue" />
          <div>
            <h3 className="text-sm font-bold text-text-primary">Previous Budgets Review</h3>
            <p className="text-xs text-text-secondary">
              Audit historical adherence across prior billing periods
            </p>
          </div>
        </div>

        {previousBudgets.length === 0 ? (
          <p className="text-xs text-text-secondary py-6 text-center">
            No prior month budget history recorded before {formatMonthYear(selectedMonth, selectedYear)}.
          </p>
        ) : (
          <>
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-border text-text-secondary uppercase tracking-wider text-[11px]">
                    <th className="py-2.5 pr-4 font-semibold">Period</th>
                    <th className="py-2.5 px-3 font-semibold">Scope</th>
                    <th className="py-2.5 px-3 font-semibold text-right">Budgeted</th>
                    <th className="py-2.5 px-3 font-semibold text-right">Actual Spent</th>
                    <th className="py-2.5 px-3 font-semibold text-right">Variance</th>
                    <th className="py-2.5 pl-3 font-semibold text-right">Outcome</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-subtle">
                  {previousBudgets.map(({ budget, spent, remaining, status }) => (
                    <tr key={budget.id} className="hover:bg-bg-hover/60 transition-colors">
                      <td className="py-3 pr-4 font-semibold text-text-primary whitespace-nowrap">
                        {formatMonthYear(budget.month, budget.year)}
                      </td>
                      <td className="py-3 px-3 text-text-primary">{budget.category}</td>
                      <td className="py-3 px-3 text-right tabular-nums text-text-secondary">
                        {formatCurrency(budget.amount, currency)}
                      </td>
                      <td className="py-3 px-3 text-right tabular-nums font-semibold text-text-primary">
                        {formatCurrency(spent, currency)}
                      </td>
                      <td
                        className={`py-3 px-3 text-right tabular-nums font-semibold ${
                          remaining >= 0 ? 'text-accent-green' : 'text-accent-danger'
                        }`}
                      >
                        {remaining >= 0
                          ? `+${formatCurrency(remaining, currency)}`
                          : `-${formatCurrency(Math.abs(remaining), currency)}`}
                      </td>
                      <td className="py-3 pl-3 text-right">
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md font-semibold ${
                            status === 'exceeded'
                              ? 'bg-accent-danger-soft text-accent-danger'
                              : 'bg-accent-green-soft text-accent-green'
                          }`}
                        >
                          {status === 'exceeded' ? (
                            <AlertTriangle className="w-3 h-3" />
                          ) : (
                            <CheckCircle2 className="w-3 h-3" />
                          )}
                          <span>{status === 'exceeded' ? 'Overspent' : 'Within Limit'}</span>
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="md:hidden space-y-2.5">
              {previousBudgets.map(({ budget, spent, remaining, status }) => (
                <div
                  key={budget.id}
                  className="p-3.5 rounded-xl bg-bg-elevated border border-border-subtle space-y-2 text-xs"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-bold text-text-primary truncate">{budget.category}</p>
                      <p className="text-[11px] text-text-secondary">
                        {formatMonthYear(budget.month, budget.year)}
                      </p>
                    </div>
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold shrink-0 ${
                        status === 'exceeded'
                          ? 'bg-accent-danger-soft text-accent-danger'
                          : 'bg-accent-green-soft text-accent-green'
                      }`}
                    >
                      {status === 'exceeded' ? (
                        <AlertTriangle className="w-3 h-3" />
                      ) : (
                        <CheckCircle2 className="w-3 h-3" />
                      )}
                      <span>{status === 'exceeded' ? 'Overspent' : 'Within Limit'}</span>
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-2 pt-1.5 border-t border-border-subtle tabular-nums">
                    <div>
                      <p className="text-[10px] uppercase tracking-wider text-text-secondary">Budget</p>
                      <p className="font-semibold text-text-primary mt-0.5 truncate">
                        {formatCurrency(budget.amount, currency)}
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] uppercase tracking-wider text-text-secondary">Spent</p>
                      <p className="font-semibold text-text-primary mt-0.5 truncate">
                        {formatCurrency(spent, currency)}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-[10px] uppercase tracking-wider text-text-secondary">Variance</p>
                      <p
                        className={`font-semibold mt-0.5 truncate ${
                          remaining >= 0 ? 'text-accent-green' : 'text-accent-danger'
                        }`}
                      >
                        {remaining >= 0
                          ? `+${formatCurrency(remaining, currency)}`
                          : `-${formatCurrency(Math.abs(remaining), currency)}`}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </section>

      <BudgetModal
        isOpen={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditingBudget(null);
        }}
        defaultMonth={selectedMonth}
        defaultYear={selectedYear}
        editingBudget={editingBudget}
      />

      <ConfirmDialog
        isOpen={Boolean(deletingBudget)}
        onClose={() => setDeletingBudget(null)}
        onConfirm={handleConfirmDelete}
        title="Delete Budget"
        description={`Remove the ${deletingBudget?.category} budget for ${
          deletingBudget ? formatMonthYear(deletingBudget.month, deletingBudget.year) : ''
        }?`}
        confirmLabel="Delete"
        loading={deletingBusy}
      />
    </div>
  );
};
