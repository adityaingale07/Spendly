import React, { useEffect, useState } from 'react';
import { Modal } from '@/components/ui/Modal';
import { useFinance } from '@/context/FinanceContext';
import { useToast } from '@/context/ToastContext';
import { EXPENSE_CATEGORIES, type Budget } from '@/types';
import { getErrorMessage } from '@/utils/errors';
import { getCurrencySymbol } from '@/utils/format';

interface BudgetModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultMonth?: number;
  defaultYear?: number;
  editingBudget?: Budget | null;
}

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

export const BudgetModal: React.FC<BudgetModalProps> = ({
  isOpen,
  onClose,
  defaultMonth,
  defaultYear,
  editingBudget = null,
}) => {
  const { saveBudget, currency } = useFinance();
  const { showToast } = useToast();

  const now = new Date();
  const [category, setCategory] = useState<string>('Overall');
  const [amount, setAmount] = useState('');
  const [month, setMonth] = useState(defaultMonth ?? now.getMonth() + 1);
  const [year, setYear] = useState(defaultYear ?? now.getFullYear());
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setError('');
    if (editingBudget) {
      setCategory(editingBudget.category);
      setAmount(String(editingBudget.amount));
      setMonth(editingBudget.month);
      setYear(editingBudget.year);
      setNotes(editingBudget.notes || '');
    } else {
      setCategory('Overall');
      setAmount('');
      setMonth(defaultMonth ?? now.getMonth() + 1);
      setYear(defaultYear ?? now.getFullYear());
      setNotes('');
    }
  }, [isOpen, editingBudget, defaultMonth, defaultYear]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const num = Number(amount);
    if (!amount || Number.isNaN(num) || num <= 0) {
      setError('Enter a valid monthly limit greater than 0.');
      return;
    }

    setSubmitting(true);
    try {
      await saveBudget(
        {
          category,
          amount: num,
          month,
          year,
          notes: notes.trim(),
        },
        editingBudget?.id
      );
      showToast({
        title: editingBudget ? 'Budget updated' : 'Budget created',
        description: `${category} limit saved for ${MONTHS[month - 1]} ${year}.`,
        variant: 'success',
      });
      onClose();
    } catch (err) {
      showToast({
        title: 'Unable to save budget',
        description: getErrorMessage(err, 'Unable to save budget to Supabase.'),
        variant: 'error',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const years = [now.getFullYear() - 1, now.getFullYear(), now.getFullYear() + 1];

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={editingBudget ? 'Edit Budget Allocation' : 'Create Monthly Budget'}
      subtitle="Set spending limits tracked automatically against live expense transactions."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="bdg-category" className="block text-xs font-semibold text-text-secondary mb-1.5">
            Budget Scope / Category
          </label>
          <select
            id="bdg-category"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="bank-input w-full px-3.5 py-2.5 text-sm"
          >
            <option value="Overall">Overall Monthly Budget</option>
            {EXPENSE_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="bdg-amount" className="block text-xs font-semibold text-text-secondary mb-1.5">
            Monthly Limit ({getCurrencySymbol(currency).trim()})
          </label>
          <input
            id="bdg-amount"
            type="number"
            step="0.01"
            min="1"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="e.g. 25000"
            className="bank-input w-full px-3.5 py-2.5 text-sm tabular-nums"
          />
          {error && <p className="text-xs text-accent-danger mt-1">{error}</p>}
        </div>

        <div className="grid grid-cols-2 gap-3.5">
          <div>
            <label htmlFor="bdg-month" className="block text-xs font-semibold text-text-secondary mb-1.5">
              Month
            </label>
            <select
              id="bdg-month"
              value={month}
              onChange={(e) => setMonth(Number(e.target.value))}
              className="bank-input w-full px-3.5 py-2.5 text-sm"
            >
              {MONTHS.map((m, idx) => (
                <option key={m} value={idx + 1}>
                  {m}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="bdg-year" className="block text-xs font-semibold text-text-secondary mb-1.5">
              Year
            </label>
            <select
              id="bdg-year"
              value={year}
              onChange={(e) => setYear(Number(e.target.value))}
              className="bank-input w-full px-3.5 py-2.5 text-sm"
            >
              {years.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label htmlFor="bdg-notes" className="block text-xs font-semibold text-text-secondary mb-1.5">
            Notes (Optional)
          </label>
          <input
            id="bdg-notes"
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="e.g. Includes groceries & weekend dining"
            className="bank-input w-full px-3.5 py-2.5 text-sm"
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
            {submitting ? 'Saving...' : editingBudget ? 'Update Budget' : 'Save Budget'}
          </button>
        </div>
      </form>
    </Modal>
  );
};
