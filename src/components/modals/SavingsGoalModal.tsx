import React, { useEffect, useState } from 'react';
import { Modal } from '@/components/ui/Modal';
import { useFinance } from '@/context/FinanceContext';
import { useToast } from '@/context/ToastContext';
import type { SavingsGoal } from '@/types';
import { getErrorMessage } from '@/utils/errors';
import { getCurrencySymbol } from '@/utils/format';

interface SavingsGoalModalProps {
  isOpen: boolean;
  onClose: () => void;
  editingGoal?: SavingsGoal | null;
}

const GOAL_CATEGORIES = [
  'Emergency Fund',
  'Wealth Reserve',
  'Travel',
  'Home & Property',
  'Education',
  'Vehicle',
  'Hardware',
  'Retirement',
];

export const SavingsGoalModal: React.FC<SavingsGoalModalProps> = ({
  isOpen,
  onClose,
  editingGoal = null,
}) => {
  const { addSavingsGoal, editSavingsGoal, currency } = useFinance();
  const { showToast } = useToast();

  const [title, setTitle] = useState('');
  const [targetAmount, setTargetAmount] = useState('');
  const [currentAmount, setCurrentAmount] = useState('0');
  const [targetDate, setTargetDate] = useState('');
  const [category, setCategory] = useState('Emergency Fund');
  const [notes, setNotes] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setErrors({});
    if (editingGoal) {
      setTitle(editingGoal.title);
      setTargetAmount(String(editingGoal.target_amount));
      setCurrentAmount(String(editingGoal.current_amount));
      setTargetDate(editingGoal.target_date ?? '');
      setCategory(editingGoal.category || 'Wealth Reserve');
      setNotes(editingGoal.notes || '');
    } else {
      setTitle('');
      setTargetAmount('');
      setCurrentAmount('0');
      setTargetDate('');
      setCategory('Emergency Fund');
      setNotes('');
    }
  }, [isOpen, editingGoal]);

  const validate = () => {
    const next: Record<string, string> = {};
    if (!title.trim()) next.title = 'Enter a goal title.';
    const target = Number(targetAmount);
    if (!targetAmount || Number.isNaN(target) || target <= 0) {
      next.targetAmount = 'Target amount must be greater than 0.';
    }
    const current = Number(currentAmount || 0);
    if (Number.isNaN(current) || current < 0) {
      next.currentAmount = 'Current amount cannot be negative.';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    setSubmitting(true);
    try {
      const payload = {
        title: title.trim(),
        target_amount: Number(targetAmount),
        current_amount: Number(currentAmount || 0),
        target_date: targetDate || null,
        category,
        notes: notes.trim(),
      };
      if (editingGoal) {
        await editSavingsGoal(editingGoal.id, payload);
        showToast({
          title: 'Goal updated',
          description: `${payload.title} saved successfully.`,
          variant: 'success',
        });
      } else {
        await addSavingsGoal(payload);
        showToast({
          title: 'Savings goal created',
          description: `Tracking progress toward ${payload.title}.`,
          variant: 'success',
        });
      }
      onClose();
    } catch (err) {
      showToast({
        title: 'Unable to save goal',
        description: getErrorMessage(err, 'Unable to save savings goal to Supabase.'),
        variant: 'error',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={editingGoal ? 'Edit Savings Goal' : 'Create Savings Goal'}
      subtitle="Build dedicated wealth targets and track contributions over time."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="goal-title" className="block text-xs font-semibold text-text-secondary mb-1.5">
            Goal Title
          </label>
          <input
            id="goal-title"
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. 6-Month Emergency Reserve"
            className="bank-input w-full px-3.5 py-2.5 text-sm"
          />
          {errors.title && <p className="text-xs text-accent-danger mt-1">{errors.title}</p>}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label htmlFor="goal-target" className="block text-xs font-semibold text-text-secondary mb-1.5">
              Target Amount ({getCurrencySymbol(currency).trim()})
            </label>
            <input
              id="goal-target"
              type="number"
              step="0.01"
              min="1"
              value={targetAmount}
              onChange={(e) => setTargetAmount(e.target.value)}
              placeholder="e.g. 500000"
              className="bank-input w-full px-3.5 py-2.5 text-sm tabular-nums"
            />
            {errors.targetAmount && (
              <p className="text-xs text-accent-danger mt-1">{errors.targetAmount}</p>
            )}
          </div>

          <div>
            <label htmlFor="goal-current" className="block text-xs font-semibold text-text-secondary mb-1.5">
              Initial / Saved Amount ({getCurrencySymbol(currency).trim()})
            </label>
            <input
              id="goal-current"
              type="number"
              step="0.01"
              min="0"
              value={currentAmount}
              onChange={(e) => setCurrentAmount(e.target.value)}
              placeholder="0"
              className="bank-input w-full px-3.5 py-2.5 text-sm tabular-nums"
            />
            {errors.currentAmount && (
              <p className="text-xs text-accent-danger mt-1">{errors.currentAmount}</p>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label htmlFor="goal-category" className="block text-xs font-semibold text-text-secondary mb-1.5">
              Goal Category
            </label>
            <select
              id="goal-category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="bank-input w-full px-3.5 py-2.5 text-sm"
            >
              {GOAL_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="goal-date" className="block text-xs font-semibold text-text-secondary mb-1.5">
              Target Date (Optional)
            </label>
            <input
              id="goal-date"
              type="date"
              value={targetDate}
              onChange={(e) => setTargetDate(e.target.value)}
              className="bank-input w-full px-3.5 py-2.5 text-sm"
            />
          </div>
        </div>

        <div>
          <label htmlFor="goal-notes" className="block text-xs font-semibold text-text-secondary mb-1.5">
            Notes (Optional)
          </label>
          <textarea
            id="goal-notes"
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Funding strategy or target notes..."
            className="bank-input w-full px-3.5 py-2.5 text-sm resize-none"
          />
        </div>

        <div className="flex items-center justify-end gap-2.5 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 rounded-xl text-sm font-semibold border border-border bg-bg-elevated text-text-primary hover:bg-bg-hover transition-colors"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="px-5 py-2.5 rounded-xl text-sm font-semibold bg-accent-green text-accent-green-fg hover:opacity-90 transition-opacity disabled:opacity-50"
          >
            {submitting ? 'Saving...' : editingGoal ? 'Update Goal' : 'Create Goal'}
          </button>
        </div>
      </form>
    </Modal>
  );
};
