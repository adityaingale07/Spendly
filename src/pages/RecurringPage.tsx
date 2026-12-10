import React, { useMemo, useState } from 'react';
import {
  CalendarClock,
  CheckCircle2,
  Edit3,
  PauseCircle,
  PlayCircle,
  Plus,
  Repeat,
  Trash2,
} from 'lucide-react';
import { RecurringPaymentModal } from '@/components/modals/RecurringPaymentModal';
import { AnimatedCounter } from '@/components/ui/AnimatedCounter';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { EmptyState } from '@/components/ui/EmptyState';
import { useFinance } from '@/context/FinanceContext';
import { useTheme } from '@/context/ThemeContext';
import { useToast } from '@/context/ToastContext';
import type { RecurringFrequency, RecurringPayment } from '@/types';
import { getCategoryMeta } from '@/utils/categories';
import { getErrorMessage } from '@/utils/errors';
import { formatCurrency, formatDisplayDate } from '@/utils/format';

export const RecurringPage: React.FC = () => {
  const {
    recurringPayments,
    currency,
    dateFormat,
    toggleRecurringActive,
    recordRecurringAsTransaction,
    removeRecurringPayment,
  } = useFinance();
  const { theme } = useTheme();
  const { showToast } = useToast();

  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');
  const [freqFilter, setFreqFilter] = useState<'all' | RecurringFrequency>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<RecurringPayment | null>(null);
  const [deletingItem, setDeletingItem] = useState<RecurringPayment | null>(null);
  const [deletingBusy, setDeletingBusy] = useState(false);

  const summary = useMemo(() => {
    let monthlyEquivalent = 0;
    let activeCount = 0;
    let dueSoonCount = 0;

    const now = new Date();
    const todayStr = now.toISOString().slice(0, 10);
    const in7 = new Date(now);
    in7.setDate(in7.getDate() + 7);
    const limitStr = in7.toISOString().slice(0, 10);

    for (const item of recurringPayments) {
      if (!item.is_active) continue;
      activeCount += 1;

      if (item.type === 'expense') {
        if (item.frequency === 'weekly') monthlyEquivalent += item.amount * 4.333;
        else if (item.frequency === 'monthly') monthlyEquivalent += item.amount;
        else monthlyEquivalent += item.amount / 12;
      }

      if (item.next_payment_date >= todayStr && item.next_payment_date <= limitStr) {
        dueSoonCount += 1;
      }
    }

    return { monthlyEquivalent, activeCount, dueSoonCount };
  }, [recurringPayments]);

  const filteredItems = useMemo(
    () =>
      recurringPayments.filter((item) => {
        if (statusFilter === 'active' && !item.is_active) return false;
        if (statusFilter === 'inactive' && item.is_active) return false;
        if (freqFilter !== 'all' && item.frequency !== freqFilter) return false;
        return true;
      }),
    [recurringPayments, statusFilter, freqFilter]
  );

  const handleToggle = async (item: RecurringPayment) => {
    try {
      await toggleRecurringActive(item);
      showToast({
        title: item.is_active ? 'Schedule paused' : 'Schedule activated',
        description: `${item.title} is now ${item.is_active ? 'inactive' : 'active'}.`,
        variant: 'info',
      });
    } catch (err) {
      showToast({
        title: 'Status update failed',
        description: getErrorMessage(err, 'Unable to update schedule status.'),
        variant: 'error',
      });
    }
  };

  const handleRecordNow = async (item: RecurringPayment) => {
    try {
      await recordRecurringAsTransaction(item);
      showToast({
        title: 'Payment recorded',
        description: `Logged ${item.title} to Transactions and advanced next due date.`,
        variant: 'success',
      });
    } catch (err) {
      showToast({
        title: 'Failed to log payment',
        description: getErrorMessage(err, 'Unable to log recurring payment.'),
        variant: 'error',
      });
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingItem) return;
    setDeletingBusy(true);
    try {
      await removeRecurringPayment(deletingItem.id);
      showToast({
        title: 'Schedule removed',
        description: `${deletingItem.title} deleted.`,
        variant: 'info',
      });
      setDeletingItem(null);
    } catch (err) {
      showToast({
        title: 'Delete failed',
        description: getErrorMessage(err, 'Unable to delete recurring schedule.'),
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
          <h2 className="text-lg font-bold text-text-primary">Recurring Payments & Mandates</h2>
          <p className="text-xs text-text-secondary">
            Manage weekly, monthly, and yearly scheduled bills, subscriptions, and EMIs
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setEditingItem(null);
            setModalOpen(true);
          }}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-accent-green text-accent-green-fg text-sm font-semibold hover:opacity-90 transition-opacity"
        >
          <Plus className="w-4 h-4" />
          <span>Add Recurring Payment</span>
        </button>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bank-card p-5 space-y-1.5">
          <span className="text-xs font-semibold text-text-secondary">
            Monthly Recurring Outflow
          </span>
          <div className="text-2xl font-bold text-text-primary">
            <AnimatedCounter
              value={summary.monthlyEquivalent}
              formatter={(v) => formatCurrency(v, currency)}
            />
          </div>
          <p className="text-xs text-text-secondary">Normalized monthly commitment</p>
        </div>

        <div className="bank-card p-5 space-y-1.5">
          <span className="text-xs font-semibold text-text-secondary">Active Schedules</span>
          <div className="text-2xl font-bold text-accent-green tabular-nums">
            {summary.activeCount}
          </div>
          <p className="text-xs text-text-secondary">
            {recurringPayments.length - summary.activeCount} paused schedules
          </p>
        </div>

        <div className="bank-card p-5 space-y-1.5">
          <span className="text-xs font-semibold text-text-secondary">Due Within 7 Days</span>
          <div className="text-2xl font-bold text-accent-blue tabular-nums">
            {summary.dueSoonCount}
          </div>
          <p className="text-xs text-text-secondary">Upcoming active commitments</p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center justify-between gap-3">
        <div className="w-full sm:w-auto grid grid-cols-3 sm:inline-flex items-center p-1 rounded-xl bg-bg-card border border-border">
          {(['all', 'active', 'inactive'] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold capitalize transition-all text-center ${
                statusFilter === st
                  ? 'bg-accent-green text-accent-green-fg'
                  : 'text-text-secondary hover:text-text-primary'
              }`}
            >
              {st}
            </button>
          ))}
        </div>

        <select
          value={freqFilter}
          onChange={(e) => setFreqFilter(e.target.value as 'all' | RecurringFrequency)}
          aria-label="Filter by frequency"
          className="bank-input w-full sm:w-auto px-3 py-2 text-xs font-semibold"
        >
          <option value="all">All Frequencies</option>
          <option value="weekly">Weekly</option>
          <option value="monthly">Monthly</option>
          <option value="yearly">Yearly</option>
        </select>
      </div>

      {/* List */}
      {filteredItems.length === 0 ? (
        <EmptyState
          icon={Repeat}
          title="No recurring payments found"
          description="Set up automated visibility for rent, broadband, insurance premiums, or SIPs."
          actionLabel="Add Recurring Payment"
          onAction={() => {
            setEditingItem(null);
            setModalOpen(true);
          }}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredItems.map((item) => {
            const meta = getCategoryMeta(item.category, theme);
            const Icon = meta.icon;

            return (
              <div
                key={item.id}
                className={`bank-card p-5 flex flex-col justify-between gap-4 transition-opacity ${
                  item.is_active ? 'opacity-100' : 'opacity-75'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0">
                    <div
                      className="w-10 h-10 rounded-xl bg-bg-elevated border border-border flex items-center justify-center shrink-0"
                      style={{ color: meta.color }}
                    >
                      <Icon className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-sm font-bold text-text-primary truncate">{item.title}</h3>
                      <div className="flex flex-wrap items-center gap-2 text-xs text-text-secondary mt-0.5">
                        <span>{item.category}</span>
                        <span>•</span>
                        <span className="capitalize">{item.frequency}</span>
                        <span>•</span>
                        <span>{item.payment_method}</span>
                      </div>
                    </div>
                  </div>

                  <span
                    className={`px-2 py-0.5 rounded-md text-[11px] font-semibold shrink-0 ${
                      item.is_active
                        ? 'bg-accent-green-soft text-accent-green'
                        : 'bg-bg-elevated border border-border text-text-secondary'
                    }`}
                  >
                    {item.is_active ? 'Active' : 'Inactive'}
                  </span>
                </div>

                <div className="flex items-center justify-between bg-bg-elevated/70 px-3.5 py-2.5 rounded-xl border border-border-subtle">
                  <div>
                    <p className="text-[11px] text-text-secondary">Amount</p>
                    <p
                      className={`text-base font-bold tabular-nums ${
                        item.type === 'income' ? 'text-accent-green' : 'text-text-primary'
                      }`}
                    >
                      {formatCurrency(item.amount, currency)}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-[11px] text-text-secondary flex items-center justify-end gap-1">
                      <CalendarClock className="w-3 h-3" />
                      <span>Next Payment</span>
                    </p>
                    <p className="text-xs font-semibold text-text-primary mt-0.5">
                      {formatDisplayDate(item.next_payment_date, dateFormat)}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => void handleToggle(item)}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-border bg-bg-elevated hover:bg-bg-hover text-xs font-semibold text-text-primary transition-colors"
                    >
                      {item.is_active ? (
                        <>
                          <PauseCircle className="w-3.5 h-3.5 text-accent-warning" />
                          <span>Pause</span>
                        </>
                      ) : (
                        <>
                          <PlayCircle className="w-3.5 h-3.5 text-accent-green" />
                          <span>Activate</span>
                        </>
                      )}
                    </button>

                    {item.is_active && (
                      <button
                        type="button"
                        onClick={() => void handleRecordNow(item)}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-accent-green-soft text-accent-green hover:opacity-90 text-xs font-semibold transition-opacity"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Record Payment</span>
                      </button>
                    )}
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingItem(item);
                        setModalOpen(true);
                      }}
                      aria-label={`Edit ${item.title}`}
                      className="p-1.5 rounded-lg text-text-secondary hover:text-text-primary hover:bg-bg-elevated transition-colors"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeletingItem(item)}
                      aria-label={`Delete ${item.title}`}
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

      <RecurringPaymentModal
        isOpen={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditingItem(null);
        }}
        editingItem={editingItem}
      />

      <ConfirmDialog
        isOpen={Boolean(deletingItem)}
        onClose={() => setDeletingItem(null)}
        onConfirm={handleConfirmDelete}
        title="Delete Recurring Schedule"
        description={`Remove "${deletingItem?.title}" from your recurring schedules? Existing transactions will not be deleted.`}
        confirmLabel="Delete"
        loading={deletingBusy}
      />
    </div>
  );
};
