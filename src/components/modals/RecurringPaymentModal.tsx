import React, { useEffect, useState } from 'react';
import { Modal } from '@/components/ui/Modal';
import { useFinance } from '@/context/FinanceContext';
import { useToast } from '@/context/ToastContext';
import {
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  PAYMENT_METHODS,
  type RecurringFrequency,
  type RecurringPayment,
  type TransactionType,
} from '@/types';
import { getErrorMessage } from '@/utils/errors';
import { getCurrencySymbol, toIsoDate } from '@/utils/format';

interface RecurringPaymentModalProps {
  isOpen: boolean;
  onClose: () => void;
  editingItem?: RecurringPayment | null;
}

export const RecurringPaymentModal: React.FC<RecurringPaymentModalProps> = ({
  isOpen,
  onClose,
  editingItem = null,
}) => {
  const { addRecurringPayment, editRecurringPayment, currency, profile } = useFinance();
  const { showToast } = useToast();

  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [type, setType] = useState<TransactionType>('expense');
  const [category, setCategory] = useState<string>(EXPENSE_CATEGORIES[5]); // Bills
  const [frequency, setFrequency] = useState<RecurringFrequency>('monthly');
  const [nextDate, setNextDate] = useState(toIsoDate());
  const [paymentMethod, setPaymentMethod] = useState<string>(
    profile?.default_payment_method || PAYMENT_METHODS[0]
  );
  const [isActive, setIsActive] = useState(true);
  const [notes, setNotes] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setErrors({});
    if (editingItem) {
      setTitle(editingItem.title);
      setAmount(String(editingItem.amount));
      setType(editingItem.type);
      setCategory(editingItem.category);
      setFrequency(editingItem.frequency);
      setNextDate(editingItem.next_payment_date);
      setPaymentMethod(editingItem.payment_method);
      setIsActive(editingItem.is_active);
      setNotes(editingItem.notes || '');
    } else {
      setTitle('');
      setAmount('');
      setType('expense');
      setCategory('Bills');
      setFrequency('monthly');
      setNextDate(toIsoDate());
      setPaymentMethod(profile?.default_payment_method || PAYMENT_METHODS[0]);
      setIsActive(true);
      setNotes('');
    }
  }, [isOpen, editingItem, profile?.default_payment_method]);

  const categories = type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;

  const handleTypeChange = (nextType: TransactionType) => {
    setType(nextType);
    const list: readonly string[] =
      nextType === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
    if (!list.includes(category)) {
      setCategory(list[0]);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const nextErrors: Record<string, string> = {};
    if (!title.trim()) nextErrors.title = 'Enter a schedule title.';
    const num = Number(amount);
    if (!amount || Number.isNaN(num) || num <= 0) nextErrors.amount = 'Enter a valid amount > 0.';
    if (!nextDate) nextErrors.nextDate = 'Select the next payment date.';
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSubmitting(true);
    try {
      const payload = {
        title: title.trim(),
        amount: num,
        type,
        category,
        frequency,
        next_payment_date: nextDate,
        payment_method: paymentMethod,
        is_active: isActive,
        notes: notes.trim(),
      };
      if (editingItem) {
        await editRecurringPayment(editingItem.id, payload);
        showToast({
          title: 'Recurring schedule updated',
          description: `${payload.title} saved.`,
          variant: 'success',
        });
      } else {
        await addRecurringPayment(payload);
        showToast({
          title: 'Recurring schedule added',
          description: `${payload.title} (${frequency}) scheduled.`,
          variant: 'success',
        });
      }
      onClose();
    } catch (err) {
      showToast({
        title: 'Failed to save schedule',
        description: getErrorMessage(err, 'Unable to save recurring payment to Supabase.'),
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
      title={editingItem ? 'Edit Recurring Payment' : 'New Recurring Payment'}
      subtitle="Automate visibility for EMIs, rent, subscriptions, or recurring credits."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-bg-elevated border border-border">
          <button
            type="button"
            onClick={() => handleTypeChange('expense')}
            className={`py-2 px-2 rounded-lg text-xs sm:text-sm font-semibold transition-all ${
              type === 'expense'
                ? 'bg-accent-danger-soft text-accent-danger border border-accent-danger/30'
                : 'text-text-secondary hover:text-text-primary'
            }`}
          >
            Outgoing Payment
          </button>
          <button
            type="button"
            onClick={() => handleTypeChange('income')}
            className={`py-2 px-2 rounded-lg text-xs sm:text-sm font-semibold transition-all ${
              type === 'income'
                ? 'bg-accent-green-soft text-accent-green border border-accent-green/30'
                : 'text-text-secondary hover:text-text-primary'
            }`}
          >
            Incoming Credit
          </button>
        </div>

        <div>
          <label htmlFor="rec-title" className="block text-xs font-semibold text-text-secondary mb-1.5">
            Payment Title
          </label>
          <input
            id="rec-title"
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Apartment Lease Payment"
            className="bank-input w-full px-3.5 py-2.5 text-sm"
          />
          {errors.title && <p className="text-xs text-accent-danger mt-1">{errors.title}</p>}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label htmlFor="rec-amount" className="block text-xs font-semibold text-text-secondary mb-1.5">
              Amount ({getCurrencySymbol(currency).trim()})
            </label>
            <input
              id="rec-amount"
              type="number"
              step="0.01"
              min="1"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="0.00"
              className="bank-input w-full px-3.5 py-2.5 text-sm tabular-nums"
            />
            {errors.amount && <p className="text-xs text-accent-danger mt-1">{errors.amount}</p>}
          </div>

          <div>
            <label htmlFor="rec-freq" className="block text-xs font-semibold text-text-secondary mb-1.5">
              Frequency
            </label>
            <select
              id="rec-freq"
              value={frequency}
              onChange={(e) => setFrequency(e.target.value as RecurringFrequency)}
              className="bank-input w-full px-3.5 py-2.5 text-sm"
            >
              <option value="weekly">Weekly</option>
              <option value="monthly">Monthly</option>
              <option value="yearly">Yearly</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label htmlFor="rec-category" className="block text-xs font-semibold text-text-secondary mb-1.5">
              Category
            </label>
            <select
              id="rec-category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="bank-input w-full px-3.5 py-2.5 text-sm"
            >
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="rec-date" className="block text-xs font-semibold text-text-secondary mb-1.5">
              Next Payment Date
            </label>
            <input
              id="rec-date"
              type="date"
              value={nextDate}
              onChange={(e) => setNextDate(e.target.value)}
              className="bank-input w-full px-3.5 py-2.5 text-sm"
            />
            {errors.nextDate && <p className="text-xs text-accent-danger mt-1">{errors.nextDate}</p>}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 items-end">
          <div>
            <label htmlFor="rec-method" className="block text-xs font-semibold text-text-secondary mb-1.5">
              Payment Method
            </label>
            <select
              id="rec-method"
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value)}
              className="bank-input w-full px-3.5 py-2.5 text-sm"
            >
              {PAYMENT_METHODS.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </div>

          <label className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-bg-elevated border border-border cursor-pointer">
            <span className="text-sm font-medium text-text-primary">Active Status</span>
            <input
              type="checkbox"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
              className="w-4 h-4 accent-[#36C991]"
            />
          </label>
        </div>

        <div>
          <label htmlFor="rec-notes" className="block text-xs font-semibold text-text-secondary mb-1.5">
            Notes (Optional)
          </label>
          <input
            id="rec-notes"
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Mandate reference or billing details"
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
            {submitting ? 'Saving...' : editingItem ? 'Update Schedule' : 'Save Schedule'}
          </button>
        </div>
      </form>
    </Modal>
  );
};
