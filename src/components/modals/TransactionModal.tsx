import React, { useEffect, useState } from 'react';
import { Modal } from '@/components/ui/Modal';
import { useFinance } from '@/context/FinanceContext';
import { useToast } from '@/context/ToastContext';
import {
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  PAYMENT_METHODS,
  type Transaction,
  type TransactionType,
} from '@/types';
import { getErrorMessage } from '@/utils/errors';
import { getCurrencySymbol, toIsoDate } from '@/utils/format';

interface TransactionModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultType?: TransactionType;
  editingTransaction?: Transaction | null;
}

export const TransactionModal: React.FC<TransactionModalProps> = ({
  isOpen,
  onClose,
  defaultType = 'expense',
  editingTransaction = null,
}) => {
  const { addTransaction, editTransaction, currency, profile } = useFinance();
  const { showToast } = useToast();

  const [type, setType] = useState<TransactionType>(defaultType);
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState<string>(EXPENSE_CATEGORIES[0]);
  const [date, setDate] = useState(toIsoDate());
  const [paymentMethod, setPaymentMethod] = useState<string>(
    profile?.default_payment_method || PAYMENT_METHODS[0]
  );
  const [notes, setNotes] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setErrors({});
    if (editingTransaction) {
      setType(editingTransaction.type);
      setTitle(editingTransaction.title);
      setAmount(String(editingTransaction.amount));
      setCategory(editingTransaction.category);
      setDate(editingTransaction.date);
      setPaymentMethod(editingTransaction.payment_method);
      setNotes(editingTransaction.notes || '');
    } else {
      setType(defaultType);
      setTitle('');
      setAmount('');
      setCategory(defaultType === 'income' ? INCOME_CATEGORIES[0] : EXPENSE_CATEGORIES[0]);
      setDate(toIsoDate());
      setPaymentMethod(profile?.default_payment_method || PAYMENT_METHODS[0]);
      setNotes('');
    }
  }, [isOpen, editingTransaction, defaultType, profile?.default_payment_method]);

  const categories = type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;

  const handleTypeChange = (nextType: TransactionType) => {
    setType(nextType);
    const list: readonly string[] =
      nextType === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
    if (!list.includes(category)) {
      setCategory(list[0]);
    }
  };

  const validate = () => {
    const nextErrors: Record<string, string> = {};
    if (!title.trim()) nextErrors.title = 'Please enter a transaction title.';
    const num = Number(amount);
    if (!amount || Number.isNaN(num) || num <= 0) {
      nextErrors.amount = 'Enter a valid amount greater than 0.';
    }
    if (!category) nextErrors.category = 'Select a category.';
    if (!date) nextErrors.date = 'Select a valid date.';
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    setSubmitting(true);
    try {
      const payload = {
        title: title.trim(),
        amount: Number(amount),
        type,
        category,
        date,
        payment_method: paymentMethod,
        notes: notes.trim(),
      };

      if (editingTransaction) {
        await editTransaction(editingTransaction.id, payload);
        showToast({
          title: 'Transaction updated',
          description: `${payload.title} saved successfully.`,
          variant: 'success',
        });
      } else {
        await addTransaction(payload);
        showToast({
          title: type === 'income' ? 'Income recorded' : 'Expense recorded',
          description: `${payload.title} added to your ledger.`,
          variant: 'success',
        });
      }
      onClose();
    } catch (err) {
      showToast({
        title: 'Failed to save transaction',
        description: getErrorMessage(err, 'Unable to save transaction to Supabase.'),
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
      title={editingTransaction ? 'Edit Transaction' : 'New Transaction'}
      subtitle="Record accurate income or expense activity into your Spendly ledger."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Type Segmented Toggle */}
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-text-secondary mb-1.5">
            Transaction Type
          </label>
          <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-bg-elevated border border-border">
            <button
              type="button"
              onClick={() => handleTypeChange('expense')}
              className={`py-2 rounded-lg text-sm font-semibold transition-all ${
                type === 'expense'
                  ? 'bg-accent-danger-soft text-accent-danger border border-accent-danger/30'
                  : 'text-text-secondary hover:text-text-primary'
              }`}
            >
              Expense
            </button>
            <button
              type="button"
              onClick={() => handleTypeChange('income')}
              className={`py-2 rounded-lg text-sm font-semibold transition-all ${
                type === 'income'
                  ? 'bg-accent-green-soft text-accent-green border border-accent-green/30'
                  : 'text-text-secondary hover:text-text-primary'
              }`}
            >
              Income
            </button>
          </div>
        </div>

        {/* Title */}
        <div>
          <label htmlFor="tx-title" className="block text-xs font-semibold text-text-secondary mb-1.5">
            Title
          </label>
          <input
            id="tx-title"
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={type === 'income' ? 'e.g. Monthly Salary' : 'e.g. Organic Groceries'}
            className="bank-input w-full px-3.5 py-2.5 text-sm"
          />
          {errors.title && <p className="text-xs text-accent-danger mt-1">{errors.title}</p>}
        </div>

        {/* Amount & Date */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label htmlFor="tx-amount" className="block text-xs font-semibold text-text-secondary mb-1.5">
              Amount ({getCurrencySymbol(currency).trim()})
            </label>
            <input
              id="tx-amount"
              type="number"
              step="0.01"
              min="0.01"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="0.00"
              className="bank-input w-full px-3.5 py-2.5 text-sm tabular-nums"
            />
            {errors.amount && <p className="text-xs text-accent-danger mt-1">{errors.amount}</p>}
          </div>

          <div>
            <label htmlFor="tx-date" className="block text-xs font-semibold text-text-secondary mb-1.5">
              Date
            </label>
            <input
              id="tx-date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="bank-input w-full px-3.5 py-2.5 text-sm"
            />
            {errors.date && <p className="text-xs text-accent-danger mt-1">{errors.date}</p>}
          </div>
        </div>

        {/* Category & Payment Method */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label htmlFor="tx-category" className="block text-xs font-semibold text-text-secondary mb-1.5">
              Category
            </label>
            <select
              id="tx-category"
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
            {errors.category && <p className="text-xs text-accent-danger mt-1">{errors.category}</p>}
          </div>

          <div>
            <label htmlFor="tx-method" className="block text-xs font-semibold text-text-secondary mb-1.5">
              Payment Method
            </label>
            <select
              id="tx-method"
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value)}
              className="bank-input w-full px-3.5 py-2.5 text-sm"
            >
              {PAYMENT_METHODS.map((method) => (
                <option key={method} value={method}>
                  {method}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Notes */}
        <div>
          <label htmlFor="tx-notes" className="block text-xs font-semibold text-text-secondary mb-1.5">
            Notes (Optional)
          </label>
          <textarea
            id="tx-notes"
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Merchant details, invoice ID, or memo..."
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
            {submitting
              ? 'Saving...'
              : editingTransaction
                ? 'Update Transaction'
                : type === 'income'
                  ? 'Add Income'
                  : 'Add Expense'}
          </button>
        </div>
      </form>
    </Modal>
  );
};
