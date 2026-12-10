import React, { useMemo, useState } from 'react';
import {
  Award,
  Calendar,
  CheckCircle2,
  Edit3,
  PiggyBank,
  Plus,
  Target,
  Trash2,
} from 'lucide-react';
import { SavingsGoalModal } from '@/components/modals/SavingsGoalModal';
import { AnimatedCounter } from '@/components/ui/AnimatedCounter';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { EmptyState } from '@/components/ui/EmptyState';
import { Modal } from '@/components/ui/Modal';
import { useFinance } from '@/context/FinanceContext';
import { useToast } from '@/context/ToastContext';
import type { SavingsGoal } from '@/types';
import { getErrorMessage } from '@/utils/errors';
import { formatCurrency, formatDisplayDate, getCurrencySymbol, toIsoDate } from '@/utils/format';

export const SavingsPage: React.FC = () => {
  const {
    savingsGoals,
    savingsContributions,
    currency,
    dateFormat,
    contributeToGoal,
    removeSavingsGoal,
  } = useFinance();
  const { showToast } = useToast();

  const [tab, setTab] = useState<'active' | 'completed'>('active');
  const [expandedContribs, setExpandedContribs] = useState<Record<string, boolean>>({});
  const [goalModalOpen, setGoalModalOpen] = useState(false);
  const [editingGoal, setEditingGoal] = useState<SavingsGoal | null>(null);
  const [deletingGoal, setDeletingGoal] = useState<SavingsGoal | null>(null);
  const [deletingBusy, setDeletingBusy] = useState(false);

  // Contribution modal state
  const [contribGoal, setContribGoal] = useState<SavingsGoal | null>(null);
  const [contribAmount, setContribAmount] = useState('');
  const [contribDate, setContribDate] = useState(toIsoDate());
  const [contribNotes, setContribNotes] = useState('');
  const [contribError, setContribError] = useState('');
  const [contribBusy, setContribBusy] = useState(false);

  const activeGoals = useMemo(
    () =>
      savingsGoals.filter(
        (g) => g.status !== 'completed' && g.current_amount < g.target_amount
      ),
    [savingsGoals]
  );

  const completedGoals = useMemo(
    () =>
      savingsGoals.filter(
        (g) => g.status === 'completed' || g.current_amount >= g.target_amount
      ),
    [savingsGoals]
  );

  const totals = useMemo(() => {
    const saved = savingsGoals.reduce((sum, g) => sum + g.current_amount, 0);
    const targeted = savingsGoals.reduce((sum, g) => sum + g.target_amount, 0);
    const pct = targeted > 0 ? Math.min(100, (saved / targeted) * 100) : 0;
    return { saved, targeted, pct };
  }, [savingsGoals]);

  const displayedGoals = tab === 'active' ? activeGoals : completedGoals;

  const openContribute = (goal: SavingsGoal) => {
    setContribGoal(goal);
    setContribAmount('');
    setContribDate(toIsoDate());
    setContribNotes('');
    setContribError('');
  };

  const handleSubmitContribution = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!contribGoal) return;
    const num = Number(contribAmount);
    if (!contribAmount || Number.isNaN(num) || num <= 0) {
      setContribError('Enter a contribution amount greater than 0.');
      return;
    }

    setContribBusy(true);
    try {
      await contributeToGoal({
        goal_id: contribGoal.id,
        amount: num,
        date: contribDate || toIsoDate(),
        notes: contribNotes.trim(),
      });
      showToast({
        title: 'Contribution added',
        description: `${formatCurrency(num, currency)} allocated to ${contribGoal.title}.`,
        variant: 'success',
      });
      setContribGoal(null);
    } catch (err) {
      showToast({
        title: 'Contribution failed',
        description: getErrorMessage(err, 'Unable to record contribution.'),
        variant: 'error',
      });
    } finally {
      setContribBusy(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingGoal) return;
    setDeletingBusy(true);
    try {
      await removeSavingsGoal(deletingGoal.id);
      showToast({
        title: 'Goal deleted',
        description: `${deletingGoal.title} removed.`,
        variant: 'info',
      });
      setDeletingGoal(null);
    } catch (err) {
      showToast({
        title: 'Delete failed',
        description: getErrorMessage(err, 'Unable to delete savings goal.'),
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
          <h2 className="text-lg font-bold text-text-primary">Savings & Wealth Goals</h2>
          <p className="text-xs text-text-secondary">
            Build dedicated reserves, record contributions, and track milestone progress
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setEditingGoal(null);
            setGoalModalOpen(true);
          }}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-accent-green text-accent-green-fg text-sm font-semibold hover:opacity-90 transition-opacity"
        >
          <Plus className="w-4 h-4" />
          <span>Add Savings Goal</span>
        </button>
      </div>

      {/* Overview KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bank-card p-5 space-y-1.5">
          <span className="text-xs font-semibold text-text-secondary">Total Saved Across Goals</span>
          <div className="text-2xl font-bold text-accent-green">
            <AnimatedCounter value={totals.saved} formatter={(v) => formatCurrency(v, currency)} />
          </div>
          <p className="text-xs text-text-secondary">
            Target pool: {formatCurrency(totals.targeted, currency)}
          </p>
        </div>

        <div className="bank-card p-5 space-y-1.5">
          <span className="text-xs font-semibold text-text-secondary">Overall Funding Ratio</span>
          <div className="text-2xl font-bold text-text-primary">
            <AnimatedCounter value={totals.pct} formatter={(v) => `${v.toFixed(1)}%`} />
          </div>
          <div className="w-full h-1.5 rounded-full bg-bg-elevated overflow-hidden mt-1">
            <div
              className="h-full rounded-full bg-accent-green transition-all duration-500"
              style={{ width: `${totals.pct}%` }}
            />
          </div>
        </div>

        <div className="bank-card p-5 space-y-1.5">
          <span className="text-xs font-semibold text-text-secondary">Milestones</span>
          <div className="text-2xl font-bold text-text-primary tabular-nums">
            {activeGoals.length} Active · {completedGoals.length} Completed
          </div>
          <p className="text-xs text-text-secondary">
            {savingsContributions.length} recorded contributions
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="w-full sm:w-auto grid grid-cols-2 sm:inline-flex items-center p-1 rounded-xl bg-bg-card border border-border">
        <button
          type="button"
          onClick={() => setTab('active')}
          className={`px-3 sm:px-4 py-1.5 rounded-lg text-xs font-semibold transition-all text-center ${
            tab === 'active'
              ? 'bg-accent-green text-accent-green-fg'
              : 'text-text-secondary hover:text-text-primary'
          }`}
        >
          Active Goals ({activeGoals.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('completed')}
          className={`px-3 sm:px-4 py-1.5 rounded-lg text-xs font-semibold transition-all text-center ${
            tab === 'completed'
              ? 'bg-accent-green text-accent-green-fg'
              : 'text-text-secondary hover:text-text-primary'
          }`}
        >
          Completed Goals ({completedGoals.length})
        </button>
      </div>

      {/* Goals Grid */}
      {displayedGoals.length === 0 ? (
        <EmptyState
          icon={tab === 'completed' ? Award : PiggyBank}
          title={tab === 'completed' ? 'No completed goals yet' : 'No active savings goals'}
          description={
            tab === 'completed'
              ? 'Goals automatically move here once contributions reach 100% of your target.'
              : 'Create a savings goal for an emergency fund, travel, or major purchase.'
          }
          actionLabel={tab === 'active' ? 'Create Savings Goal' : undefined}
          onAction={
            tab === 'active'
              ? () => {
                  setEditingGoal(null);
                  setGoalModalOpen(true);
                }
              : undefined
          }
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {displayedGoals.map((goal) => {
            const pct =
              goal.target_amount > 0
                ? Math.min(100, (goal.current_amount / goal.target_amount) * 100)
                : 0;
            const remaining = Math.max(0, goal.target_amount - goal.current_amount);
            const isDone = pct >= 100 || goal.status === 'completed';
            const allGoalContribs = savingsContributions.filter((c) => c.goal_id === goal.id);
            const showAllContribs = Boolean(expandedContribs[goal.id]);
            const goalContribs = showAllContribs ? allGoalContribs : allGoalContribs.slice(0, 3);

            return (
              <div key={goal.id} className="bank-card p-5 sm:p-6 flex flex-col justify-between gap-5 min-w-0">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border border-border ${
                        isDone
                          ? 'bg-accent-green-soft text-accent-green'
                          : 'bg-bg-elevated text-accent-blue'
                      }`}
                    >
                      {isDone ? <CheckCircle2 className="w-5 h-5" /> : <Target className="w-5 h-5" />}
                    </div>
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="text-base font-bold text-text-primary">{goal.title}</h3>
                        <span className="px-2 py-0.5 rounded-md text-[11px] font-semibold bg-bg-elevated border border-border text-text-secondary">
                          {goal.category}
                        </span>
                      </div>
                      {goal.target_date && (
                        <p className="text-xs text-text-secondary flex items-center gap-1 mt-1">
                          <Calendar className="w-3.5 h-3.5" />
                          <span>Target: {formatDisplayDate(goal.target_date, dateFormat)}</span>
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingGoal(goal);
                        setGoalModalOpen(true);
                      }}
                      aria-label={`Edit ${goal.title}`}
                      className="p-1.5 rounded-lg text-text-secondary hover:text-text-primary hover:bg-bg-elevated transition-colors"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeletingGoal(goal)}
                      aria-label={`Delete ${goal.title}`}
                      className="p-1.5 rounded-lg text-text-secondary hover:text-accent-danger hover:bg-accent-danger-soft transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Progress Indicator */}
                <div className="space-y-2.5">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <div>
                      <span className="text-xl font-bold tabular-nums text-text-primary">
                        {formatCurrency(goal.current_amount, currency)}
                      </span>
                      <span className="text-xs text-text-secondary ml-1.5 tabular-nums">
                        of {formatCurrency(goal.target_amount, currency)}
                      </span>
                    </div>
                    <span className="text-sm font-bold tabular-nums text-accent-green">
                      {pct.toFixed(1)}%
                    </span>
                  </div>

                  <div className="w-full h-3 rounded-full bg-bg-elevated overflow-hidden">
                    <div
                      className="h-full rounded-full bg-accent-green transition-all duration-500"
                      style={{ width: `${pct}%` }}
                    />
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-text-secondary">
                    <span>
                      {isDone
                        ? 'Target funded in full'
                        : `${formatCurrency(remaining, currency)} remaining to target`}
                    </span>
                    {!isDone && (
                      <button
                        type="button"
                        onClick={() => openContribute(goal)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-accent-green text-accent-green-fg font-semibold text-xs hover:opacity-90 transition-opacity"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Contribute</span>
                      </button>
                    )}
                  </div>
                </div>

                {/* Recent Contributions */}
                {goalContribs.length > 0 && (
                  <div className="pt-3 border-t border-border-subtle space-y-2">
                    <div className="flex items-center justify-between">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-text-secondary">
                        Contributions ({allGoalContribs.length})
                      </p>
                      {allGoalContribs.length > 3 && (
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedContribs((prev) => ({
                              ...prev,
                              [goal.id]: !prev[goal.id],
                            }))
                          }
                          className="text-[11px] font-semibold text-accent-green hover:underline"
                        >
                          {showAllContribs ? 'Show less' : `View all (${allGoalContribs.length})`}
                        </button>
                      )}
                    </div>
                    <div className="space-y-1.5">
                      {goalContribs.map((c) => (
                        <div
                          key={c.id}
                          className="flex items-center justify-between text-xs bg-bg-elevated/70 px-3 py-1.5 rounded-lg"
                        >
                          <span className="text-text-secondary truncate">
                            {formatDisplayDate(c.date, dateFormat)}
                            {c.notes ? ` · ${c.notes}` : ''}
                          </span>
                          <span className="font-semibold tabular-nums text-accent-green shrink-0 ml-2">
                            +{formatCurrency(c.amount, currency)}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Add Contribution Modal */}
      <Modal
        isOpen={Boolean(contribGoal)}
        onClose={() => setContribGoal(null)}
        title="Add Contribution"
        subtitle={contribGoal ? `Allocate funds toward ${contribGoal.title}` : undefined}
        maxWidthClass="max-w-md"
      >
        <form onSubmit={handleSubmitContribution} className="space-y-4">
          <div>
            <label htmlFor="contrib-amount" className="block text-xs font-semibold text-text-secondary mb-1.5">
              Amount ({getCurrencySymbol(currency).trim()})
            </label>
            <input
              id="contrib-amount"
              type="number"
              step="0.01"
              min="1"
              value={contribAmount}
              onChange={(e) => setContribAmount(e.target.value)}
              placeholder="e.g. 10000"
              className="bank-input w-full px-3.5 py-2.5 text-sm tabular-nums"
            />
            {contribError && <p className="text-xs text-accent-danger mt-1">{contribError}</p>}
          </div>

          <div>
            <label htmlFor="contrib-date" className="block text-xs font-semibold text-text-secondary mb-1.5">
              Contribution Date
            </label>
            <input
              id="contrib-date"
              type="date"
              value={contribDate}
              onChange={(e) => setContribDate(e.target.value)}
              className="bank-input w-full px-3.5 py-2.5 text-sm"
            />
          </div>

          <div>
            <label htmlFor="contrib-notes" className="block text-xs font-semibold text-text-secondary mb-1.5">
              Notes (Optional)
            </label>
            <input
              id="contrib-notes"
              type="text"
              value={contribNotes}
              onChange={(e) => setContribNotes(e.target.value)}
              placeholder="e.g. Monthly SIP transfer"
              className="bank-input w-full px-3.5 py-2.5 text-sm"
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setContribGoal(null)}
              className="px-4 py-2 rounded-xl text-sm font-semibold border border-border bg-bg-elevated text-text-primary hover:bg-bg-hover"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={contribBusy}
              className="px-5 py-2 rounded-xl text-sm font-semibold bg-accent-green text-accent-green-fg hover:opacity-90 disabled:opacity-50"
            >
              {contribBusy ? 'Recording...' : 'Add Contribution'}
            </button>
          </div>
        </form>
      </Modal>

      <SavingsGoalModal
        isOpen={goalModalOpen}
        onClose={() => {
          setGoalModalOpen(false);
          setEditingGoal(null);
        }}
        editingGoal={editingGoal}
      />

      <ConfirmDialog
        isOpen={Boolean(deletingGoal)}
        onClose={() => setDeletingGoal(null)}
        onConfirm={handleConfirmDelete}
        title="Delete Savings Goal"
        description={`Delete "${deletingGoal?.title}" and its recorded contribution log?`}
        confirmLabel="Delete"
        loading={deletingBusy}
      />
    </div>
  );
};
