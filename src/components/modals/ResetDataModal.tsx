import React, { useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, Loader2, ShieldAlert, XCircle } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import type { ResetScope } from '@/types';

interface ResetDataModalProps {
  isOpen: boolean;
  scope: ResetScope | null;
  onClose: () => void;
  onConfirm: (scope: ResetScope) => Promise<void>;
  loading: boolean;
  counts: {
    transactions: number;
    budgets: number;
    savingsGoals: number;
    savingsContributions: number;
    recurringPayments: number;
  };
}

interface ScopeConfig {
  title: string;
  subtitle: string;
  confirmLabel: string;
  requiresTypedReset: boolean;
  deletedItems: (counts: ResetDataModalProps['counts']) => string[];
  preservedItems: string[];
  warningText: string;
}

const SCOPE_CONFIG: Record<ResetScope, ScopeConfig> = {
  transactions: {
    title: 'Reset Transactions',
    subtitle: 'Clear all recorded income and expense entries from your ledger.',
    confirmLabel: 'Confirm Reset',
    requiresTypedReset: false,
    deletedItems: (c) => [
      `All income and expense transactions (${c.transactions} total)`,
      'Historical category spending and income ledger entries',
    ],
    preservedItems: [
      'Monthly & category budgets',
      'Savings goals and contribution logs',
      'Recurring payment schedules',
      'Your account, profile, currency, and theme preferences',
    ],
    warningText: 'This action permanently deletes all transactions and cannot be undone.',
  },
  financial_data: {
    title: 'Reset Financial Data',
    subtitle: 'Wipe all financial records while keeping your profile and preferences.',
    confirmLabel: 'Confirm Reset',
    requiresTypedReset: true,
    deletedItems: (c) => [
      `All income and expense transactions (${c.transactions})`,
      `All monthly & category budgets (${c.budgets})`,
      `All savings goals (${c.savingsGoals}) and contributions (${c.savingsContributions})`,
      `All recurring payment schedules (${c.recurringPayments})`,
      'Opening balance and monthly income target (reset to 0)',
    ],
    preservedItems: [
      'User account, email address, and password',
      'Profile name and identity details',
      'Currency and date format preferences',
      'Dark / Light theme preference',
    ],
    warningText:
      'All financial records listed above will be permanently deleted and cannot be recovered.',
  },
  start_fresh: {
    title: 'Start Fresh',
    subtitle: 'Restore your entire Spendly financial workspace to its initial empty state.',
    confirmLabel: 'Confirm Reset',
    requiresTypedReset: true,
    deletedItems: (c) => [
      `All transactions (${c.transactions}), budgets (${c.budgets}), and recurring payments (${c.recurringPayments})`,
      `All savings goals (${c.savingsGoals}) and contributions (${c.savingsContributions})`,
      'Opening balance, monthly target, and active workspace search/filter state',
    ],
    preservedItems: [
      'Authentication session, login email, and password',
      'Account profile, currency, and theme preferences',
    ],
    warningText:
      'This performs a complete workspace reset across all financial tables and cannot be undone.',
  },
};

export function isResetConfirmationValid(scope: ResetScope, input: string): boolean {
  if (scope === 'transactions') return true;
  return input === 'RESET';
}

export const ResetDataModal: React.FC<ResetDataModalProps> = ({
  isOpen,
  scope,
  onClose,
  onConfirm,
  loading,
  counts,
}) => {
  const [confirmInput, setConfirmInput] = useState('');

  useEffect(() => {
    if (isOpen) {
      setConfirmInput('');
    }
  }, [isOpen, scope]);

  if (!scope) return null;

  const config = SCOPE_CONFIG[scope];
  const isTypedValid = isResetConfirmationValid(scope, confirmInput);
  const isConfirmDisabled = loading || !isTypedValid;

  const handleConfirmClick = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isConfirmDisabled) return;
    await onConfirm(scope);
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={loading ? () => {} : onClose}
      title={config.title}
      subtitle={config.subtitle}
      maxWidthClass="max-w-lg"
    >
      <form onSubmit={handleConfirmClick} className="space-y-4">
        {/* Warning Alert */}
        <div className="p-3.5 rounded-xl bg-accent-danger-soft border border-accent-danger/35 flex items-start gap-3">
          <ShieldAlert className="w-5 h-5 text-accent-danger shrink-0 mt-0.5" />
          <div className="text-xs leading-relaxed">
            <p className="font-bold text-accent-danger">Permanent Action Warning</p>
            <p className="text-text-primary mt-0.5">{config.warningText}</p>
          </div>
        </div>

        {/* Deleted vs Preserved Breakdown */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="p-3.5 rounded-xl bg-bg-elevated border border-border space-y-2">
            <p className="text-[11px] font-bold uppercase tracking-wider text-accent-danger">
              Will Be Deleted
            </p>
            <ul className="space-y-1.5">
              {config.deletedItems(counts).map((item) => (
                <li key={item} className="flex items-start gap-2 text-xs text-text-primary">
                  <XCircle className="w-3.5 h-3.5 text-accent-danger shrink-0 mt-0.5" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="p-3.5 rounded-xl bg-bg-elevated border border-border space-y-2">
            <p className="text-[11px] font-bold uppercase tracking-wider text-accent-green">
              Will Be Preserved
            </p>
            <ul className="space-y-1.5">
              {config.preservedItems.map((item) => (
                <li key={item} className="flex items-start gap-2 text-xs text-text-primary">
                  <CheckCircle2 className="w-3.5 h-3.5 text-accent-green shrink-0 mt-0.5" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Typed RESET Confirmation */}
        {config.requiresTypedReset && (
          <div className="p-3.5 rounded-xl bg-bg-elevated border border-border space-y-2">
            <label
              htmlFor="reset-confirm-word"
              className="block text-xs font-semibold text-text-primary"
            >
              Type <span className="font-mono text-accent-danger">RESET</span> to enable confirmation
            </label>
            <input
              id="reset-confirm-word"
              type="text"
              autoComplete="off"
              spellCheck={false}
              value={confirmInput}
              onChange={(e) => setConfirmInput(e.target.value)}
              disabled={loading}
              placeholder="Type RESET in uppercase"
              className="bank-input w-full px-3.5 py-2 text-sm font-mono tracking-wide"
            />
            {confirmInput.length > 0 && confirmInput !== 'RESET' && (
              <p className="text-[11px] text-accent-warning flex items-center gap-1">
                <AlertTriangle className="w-3 h-3" />
                <span>Exact uppercase word RESET is required.</span>
              </p>
            )}
          </div>
        )}

        {/* Modal Actions */}
        <div className="flex items-center justify-end gap-2.5 pt-2">
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            className="px-4 py-2.5 rounded-xl text-sm font-semibold border border-border bg-bg-elevated text-text-primary hover:bg-bg-hover transition-colors disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isConfirmDisabled}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold bg-accent-danger text-white hover:opacity-90 transition-opacity disabled:opacity-40 disabled:cursor-not-allowed"
          >
            {loading && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>{loading ? 'Resetting...' : config.confirmLabel}</span>
          </button>
        </div>
      </form>
    </Modal>
  );
};
