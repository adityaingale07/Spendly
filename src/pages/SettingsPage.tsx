import React, { useEffect, useState } from 'react';
import {
  Database,
  Download,
  KeyRound,
  ListX,
  LogOut,
  Moon,
  RefreshCcw,
  RefreshCw,
  RotateCcw,
  Save,
  Sun,
  Trash2,
  User as UserIcon,
} from 'lucide-react';
import { ResetDataModal } from '@/components/modals/ResetDataModal';
import { SupabaseSetupModal } from '@/components/modals/SupabaseSetupModal';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { ThemeToggle } from '@/components/ui/ThemeToggle';
import { useAuth } from '@/context/AuthContext';
import { useFinance } from '@/context/FinanceContext';
import { useTheme } from '@/context/ThemeContext';
import { useToast } from '@/context/ToastContext';
import {
  PAYMENT_METHODS,
  type CurrencyCode,
  type DateFormatOption,
  type ResetScope,
} from '@/types';
import { buildCsvContent, downloadCsvFile } from '@/utils/csv';
import { getErrorMessage } from '@/utils/errors';
import { formatCurrency, SUPPORTED_CURRENCIES } from '@/utils/format';

export const SettingsPage: React.FC = () => {
  const { user, isDemoMode, isSupabaseReady, updatePassword, signOut } = useAuth();
  const {
    profile,
    transactions,
    budgets,
    savingsGoals,
    savingsContributions,
    recurringPayments,
    resetting,
    saveProfile,
    resetData,
    resetSandboxData,
  } = useFinance();
  const { theme, setTheme } = useTheme();
  const { showToast } = useToast();

  // Profile & Preferences state
  const [fullName, setFullName] = useState(profile?.full_name ?? '');
  const [currency, setCurrency] = useState<CurrencyCode>(profile?.currency ?? 'INR');
  const [openingBalance, setOpeningBalance] = useState(String(profile?.opening_balance ?? 0));
  const [monthlyTarget, setMonthlyTarget] = useState(String(profile?.monthly_income_target ?? 0));
  const [dateFormat, setDateFormat] = useState<DateFormatOption>(profile?.date_format ?? 'DD/MM/YYYY');
  const [defaultMethod, setDefaultMethod] = useState(profile?.default_payment_method ?? 'UPI');
  const [savingProfile, setSavingProfile] = useState(false);

  // Password state
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordBusy, setPasswordBusy] = useState(false);
  const [passwordError, setPasswordError] = useState('');

  // Modals
  const [showSetupModal, setShowSetupModal] = useState(false);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);
  const [activeResetScope, setActiveResetScope] = useState<ResetScope | null>(null);

  useEffect(() => {
    if (!profile) return;
    setFullName(profile.full_name || '');
    setCurrency(profile.currency || 'INR');
    setOpeningBalance(String(profile.opening_balance ?? 0));
    setMonthlyTarget(String(profile.monthly_income_target ?? 0));
    setDateFormat(profile.date_format || 'DD/MM/YYYY');
    setDefaultMethod(profile.default_payment_method || 'UPI');
  }, [profile]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      await saveProfile({
        full_name: fullName.trim() || 'Account Holder',
        currency,
        theme_preference: theme,
        opening_balance: Number(openingBalance) || 0,
        monthly_income_target: Number(monthlyTarget) || 0,
        date_format: dateFormat,
        default_payment_method: defaultMethod,
      });
      showToast({
        title: 'Settings saved',
        description: 'Profile, currency, and financial preferences updated.',
        variant: 'success',
      });
    } catch (err) {
      showToast({
        title: 'Save failed',
        description: getErrorMessage(err, 'Unable to save settings.'),
        variant: 'error',
      });
    } finally {
      setSavingProfile(false);
    }
  };

  const handleThemeSelect = async (nextTheme: 'dark' | 'light') => {
    setTheme(nextTheme);
    try {
      await saveProfile({ theme_preference: nextTheme });
    } catch {
      // localStorage already preserves theme cleanly
    }
  };

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError('');
    if (newPassword.length < 8) {
      setPasswordError('Password must be at least 8 characters long.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError('Passwords do not match.');
      return;
    }

    setPasswordBusy(true);
    const result = await updatePassword(newPassword);
    setPasswordBusy(false);

    if (result.error) {
      setPasswordError(result.error);
      return;
    }

    setNewPassword('');
    setConfirmPassword('');
    showToast({
      title: 'Password updated',
      description: 'Your account password has been changed.',
      variant: 'success',
    });
  };

  const handleExportAllJson = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      profile,
      transactions,
      budgets,
      savingsGoals,
      recurringPayments,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `spendly-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast({
      title: 'Full backup downloaded',
      description: 'Exported profile, transactions, budgets, goals, and recurring schedules.',
      variant: 'success',
    });
  };

  const handleExecuteReset = async (scope: ResetScope) => {
    try {
      const result = await resetData(scope);
      setActiveResetScope(null);

      if (scope === 'transactions') {
        showToast({
          title: 'Transactions reset',
          description: `Deleted ${result.deleted_transactions} transaction(s). Budgets, goals, and recurring schedules remain intact.`,
          variant: 'success',
        });
      } else if (scope === 'financial_data') {
        showToast({
          title: 'Financial data reset',
          description:
            'Cleared transactions, budgets, savings goals, contributions, and recurring schedules.',
          variant: 'success',
        });
      } else {
        showToast({
          title: 'Workspace restored',
          description: 'Your financial workspace has been reset to its initial empty state.',
          variant: 'success',
        });
      }
    } catch (err) {
      showToast({
        title: 'Reset failed',
        description: getErrorMessage(err, 'Unable to complete data reset.'),
        variant: 'error',
      });
    }
  };

  const handleExportAllCsv = () => {
    const csv = buildCsvContent(
      ['Date', 'Title', 'Type', 'Category', 'Payment Method', 'Amount', 'Currency', 'Notes'],
      transactions.map((tx) => [
        tx.date,
        tx.title,
        tx.type,
        tx.category,
        tx.payment_method,
        tx.amount.toFixed(2),
        currency,
        tx.notes,
      ])
    );
    downloadCsvFile(`spendly-transactions-${new Date().toISOString().slice(0, 10)}`, csv);
    showToast({
      title: 'CSV exported',
      description: `Downloaded ${transactions.length} transactions.`,
      variant: 'success',
    });
  };

  return (
    <div className="max-w-4xl space-y-6">
      <div>
        <h2 className="text-lg font-bold text-text-primary">Account & Platform Preferences</h2>
        <p className="text-xs text-text-secondary">
          Configure your profile, Indian currency formatting, Midnight Banking theme, and security
        </p>
      </div>

      {/* 1. Profile & Financial Preferences */}
      <form onSubmit={handleSaveProfile} className="bank-card p-4 sm:p-6 space-y-5">
        <div className="flex items-center gap-2.5 pb-3 border-b border-border-subtle">
          <UserIcon className="w-4 h-4 text-accent-green" />
          <h3 className="text-sm font-bold text-text-primary">Profile & Currency Settings</h3>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="set-name" className="block text-xs font-semibold text-text-secondary mb-1.5">
              Full Name
            </label>
            <input
              id="set-name"
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="bank-input w-full px-3.5 py-2.5 text-sm"
            />
          </div>

          <div>
            <label htmlFor="set-email" className="block text-xs font-semibold text-text-secondary mb-1.5">
              Email Address
            </label>
            <input
              id="set-email"
              type="email"
              value={profile?.email || user?.email || ''}
              disabled
              className="bank-input w-full px-3.5 py-2.5 text-sm opacity-70 cursor-not-allowed"
            />
          </div>

          <div>
            <label htmlFor="set-currency" className="block text-xs font-semibold text-text-secondary mb-1.5">
              Primary Currency
            </label>
            <select
              id="set-currency"
              value={currency}
              onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
              className="bank-input w-full px-3.5 py-2.5 text-sm"
            >
              {SUPPORTED_CURRENCIES.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.label}
                </option>
              ))}
            </select>
            <p className="text-[11px] text-text-secondary mt-1">
              Preview: <span className="tabular-nums font-semibold">{formatCurrency(125480.5, currency)}</span>
            </p>
          </div>

          <div>
            <label htmlFor="set-opening" className="block text-xs font-semibold text-text-secondary mb-1.5">
              Opening Account Balance ({currency})
            </label>
            <input
              id="set-opening"
              type="number"
              step="0.01"
              value={openingBalance}
              onChange={(e) => setOpeningBalance(e.target.value)}
              className="bank-input w-full px-3.5 py-2.5 text-sm tabular-nums"
            />
          </div>

          <div>
            <label htmlFor="set-date-format" className="block text-xs font-semibold text-text-secondary mb-1.5">
              Date Display Format
            </label>
            <select
              id="set-date-format"
              value={dateFormat}
              onChange={(e) => setDateFormat(e.target.value as DateFormatOption)}
              className="bank-input w-full px-3.5 py-2.5 text-sm"
            >
              <option value="DD/MM/YYYY">DD/MM/YYYY (Indian Standard)</option>
              <option value="MM/DD/YYYY">MM/DD/YYYY</option>
              <option value="YYYY-MM-DD">YYYY-MM-DD (ISO)</option>
            </select>
          </div>

          <div>
            <label htmlFor="set-method" className="block text-xs font-semibold text-text-secondary mb-1.5">
              Default Payment Method
            </label>
            <select
              id="set-method"
              value={defaultMethod}
              onChange={(e) => setDefaultMethod(e.target.value)}
              className="bank-input w-full px-3.5 py-2.5 text-sm"
            >
              {PAYMENT_METHODS.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex justify-end pt-2">
          <button
            type="submit"
            disabled={savingProfile}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-accent-green text-accent-green-fg text-sm font-semibold hover:opacity-90 transition-opacity disabled:opacity-50"
          >
            <Save className="w-4 h-4" />
            <span>{savingProfile ? 'Saving...' : 'Save Preferences'}</span>
          </button>
        </div>
      </form>

      {/* 2. Theme Preferences */}
      <section className="bank-card p-4 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-border-subtle">
          <div>
            <h3 className="text-sm font-bold text-text-primary">Midnight Banking Appearance</h3>
            <p className="text-xs text-text-secondary mt-0.5">
              Preference is persisted in localStorage with zero flash on reload
            </p>
          </div>
          <ThemeToggle variant="segmented" />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <button
            type="button"
            onClick={() => void handleThemeSelect('dark')}
            className={`p-4 rounded-2xl border text-left transition-all ${
              theme === 'dark'
                ? 'border-accent-green ring-1 ring-accent-green/40'
                : 'border-border hover:border-border-strong'
            }`}
            style={{ backgroundColor: '#0B1420', color: '#F5F8FC' }}
          >
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2 font-bold text-sm">
                <Moon className="w-4 h-4" style={{ color: '#36C991' }} />
                <span>Premium Dark Mode</span>
              </div>
              {theme === 'dark' && (
                <span
                  className="text-[10px] font-bold uppercase px-2 py-0.5 rounded"
                  style={{ backgroundColor: 'rgba(54, 201, 145, 0.16)', color: '#36C991' }}
                >
                  Active
                </span>
              )}
            </div>
            <div
              className="p-3 rounded-xl border space-y-1.5"
              style={{ backgroundColor: '#162536', borderColor: '#26394A' }}
            >
              <div className="text-[11px]" style={{ color: '#9BAFC1' }}>
                Available Balance
              </div>
              <div className="text-base font-bold tabular-nums" style={{ color: '#F5F8FC' }}>
                ₹4,85,200
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => void handleThemeSelect('light')}
            className={`p-4 rounded-2xl border text-left transition-all ${
              theme === 'light'
                ? 'border-accent-green ring-1 ring-accent-green/40'
                : 'border-border hover:border-border-strong'
            }`}
            style={{ backgroundColor: '#F3F6F8', color: '#172536' }}
          >
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2 font-bold text-sm">
                <Sun className="w-4 h-4" style={{ color: '#168D65' }} />
                <span>Premium Light Mode</span>
              </div>
              {theme === 'light' && (
                <span
                  className="text-[10px] font-bold uppercase px-2 py-0.5 rounded"
                  style={{ backgroundColor: 'rgba(22, 141, 101, 0.14)', color: '#168D65' }}
                >
                  Active
                </span>
              )}
            </div>
            <div
              className="p-3 rounded-xl border space-y-1.5"
              style={{ backgroundColor: '#FFFFFF', borderColor: '#E3EAF0' }}
            >
              <div className="text-[11px]" style={{ color: '#718096' }}>
                Available Balance
              </div>
              <div className="text-base font-bold tabular-nums" style={{ color: '#172536' }}>
                ₹4,85,200
              </div>
            </div>
          </button>
        </div>
      </section>

      {/* 3. Data Preferences & Backend Connection */}
      <section className="bank-card p-4 sm:p-6 space-y-4">
        <div className="flex items-center gap-2.5 pb-3 border-b border-border-subtle">
          <Database className="w-4 h-4 text-accent-blue" />
          <h3 className="text-sm font-bold text-text-primary">Data Preferences & Sync</h3>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-xl bg-bg-elevated border border-border">
          <div>
            <p className="text-xs font-bold text-text-primary">
              Backend Status:{' '}
              <span className={isDemoMode ? 'text-accent-blue' : 'text-accent-green'}>
                {isDemoMode
                  ? 'Local Preview Sandbox'
                  : isSupabaseReady
                    ? 'Connected to Supabase PostgreSQL + RLS'
                    : 'Awaiting Credentials'}
              </span>
            </p>
            <p className="text-xs text-text-secondary mt-0.5">
              {isDemoMode
                ? 'Records persist locally in your browser. Connect Supabase anytime for cloud sync.'
                : 'Your financial ledger is secured with Supabase Authentication and Row Level Security.'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowSetupModal(true)}
            className="px-3.5 py-2 rounded-xl border border-border bg-bg-card hover:bg-bg-hover text-xs font-semibold text-text-primary shrink-0"
          >
            Supabase Setup Guide
          </button>
        </div>

        <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-2.5 sm:gap-3">
          <button
            type="button"
            onClick={handleExportAllCsv}
            className="inline-flex items-center justify-center sm:justify-start gap-2 px-4 py-2 rounded-xl border border-border bg-bg-elevated hover:bg-bg-hover text-xs font-semibold text-text-primary transition-colors"
          >
            <Download className="w-4 h-4 text-accent-green" />
            <span>Export Transactions CSV</span>
          </button>

          <button
            type="button"
            onClick={handleExportAllJson}
            className="inline-flex items-center justify-center sm:justify-start gap-2 px-4 py-2 rounded-xl border border-border bg-bg-elevated hover:bg-bg-hover text-xs font-semibold text-text-primary transition-colors"
          >
            <Download className="w-4 h-4 text-accent-blue" />
            <span>Export Full JSON Backup</span>
          </button>

          {isDemoMode && (
            <button
              type="button"
              onClick={() => setConfirmResetOpen(true)}
              className="inline-flex items-center justify-center sm:justify-start gap-2 px-4 py-2 rounded-xl border border-accent-warning/30 bg-accent-warning-soft text-accent-warning text-xs font-semibold hover:opacity-90 transition-opacity"
            >
              <RefreshCw className="w-4 h-4" />
              <span>Restore Demo Sample Data</span>
            </button>
          )}
        </div>
      </section>

      {/* 4. Data Management */}
      <section className="bank-card p-4 sm:p-6 space-y-4" aria-label="Data Management">
        <div className="flex items-center justify-between gap-3 pb-3 border-b border-border-subtle">
          <div className="flex items-center gap-2.5">
            <Trash2 className="w-4 h-4 text-accent-danger" />
            <div>
              <h3 className="text-sm font-bold text-text-primary">Data Management</h3>
              <p className="text-xs text-text-secondary mt-0.5">
                Permanently clear transactions or reset your entire financial workspace
              </p>
            </div>
          </div>
          <span className="hidden sm:inline-flex text-[11px] font-medium text-text-secondary tabular-nums px-2.5 py-1 rounded-lg bg-bg-elevated border border-border">
            {transactions.length} tx · {budgets.length} budgets · {savingsGoals.length} goals
          </span>
        </div>

        <div className="space-y-3">
          {/* A. Reset Transactions */}
          <div className="p-4 rounded-xl bg-bg-elevated border border-border flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-xl bg-accent-warning-soft text-accent-warning flex items-center justify-center shrink-0 mt-0.5">
                <ListX className="w-4 h-4" />
              </div>
              <div className="space-y-0.5">
                <p className="text-sm font-bold text-text-primary">Reset Transactions</p>
                <p className="text-xs text-text-secondary leading-relaxed">
                  Deletes all income and expense transactions ({transactions.length}) while preserving budgets, savings goals, and recurring payments.
                </p>
              </div>
            </div>
            <button
              type="button"
              disabled={resetting}
              onClick={() => setActiveResetScope('transactions')}
              className="w-full sm:w-auto px-4 py-2 rounded-xl border border-accent-warning/40 bg-accent-warning-soft text-accent-warning text-xs font-semibold hover:opacity-90 transition-opacity shrink-0 disabled:opacity-50"
            >
              Reset Transactions
            </button>
          </div>

          {/* B. Reset Financial Data */}
          <div className="p-4 rounded-xl bg-bg-elevated border border-border flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-xl bg-accent-danger-soft text-accent-danger flex items-center justify-center shrink-0 mt-0.5">
                <RotateCcw className="w-4 h-4" />
              </div>
              <div className="space-y-0.5">
                <p className="text-sm font-bold text-text-primary">Reset Financial Data</p>
                <p className="text-xs text-text-secondary leading-relaxed">
                  Deletes all transactions, budgets, savings goals, contributions, and recurring payments. Keeps your account, profile, currency, and theme.
                </p>
              </div>
            </div>
            <button
              type="button"
              disabled={resetting}
              onClick={() => setActiveResetScope('financial_data')}
              className="w-full sm:w-auto px-4 py-2 rounded-xl border border-accent-danger/40 bg-accent-danger-soft text-accent-danger text-xs font-semibold hover:opacity-90 transition-opacity shrink-0 disabled:opacity-50"
            >
              Reset Financial Data
            </button>
          </div>

          {/* C. Start Fresh */}
          <div className="p-4 rounded-xl bg-bg-elevated border border-accent-danger/25 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-xl bg-accent-danger text-white flex items-center justify-center shrink-0 mt-0.5">
                <RefreshCcw className="w-4 h-4" />
              </div>
              <div className="space-y-0.5">
                <p className="text-sm font-bold text-text-primary">Start Fresh</p>
                <p className="text-xs text-text-secondary leading-relaxed">
                  Complete financial workspace reset. Clears all financial records and restores the initial empty state while keeping authentication intact.
                </p>
              </div>
            </div>
            <button
              type="button"
              disabled={resetting}
              onClick={() => setActiveResetScope('start_fresh')}
              className="w-full sm:w-auto px-4 py-2 rounded-xl bg-accent-danger text-white text-xs font-semibold hover:opacity-90 transition-opacity shrink-0 disabled:opacity-50"
            >
              Start Fresh
            </button>
          </div>
        </div>
      </section>

      {/* 5. Password Management & Account */}
      <section className="bank-card p-4 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-border-subtle">
          <div className="flex items-center gap-2.5">
            <KeyRound className="w-4 h-4 text-accent-green" />
            <h3 className="text-sm font-bold text-text-primary">Security & Password Management</h3>
          </div>
          <button
            type="button"
            onClick={() => void signOut()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-accent-danger-soft text-accent-danger text-xs font-semibold hover:opacity-90"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </div>

        <form onSubmit={handlePasswordChange} className="space-y-4">
          {passwordError && (
            <div className="p-3 rounded-xl bg-accent-danger-soft border border-accent-danger/30 text-xs text-accent-danger">
              {passwordError}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="sec-new-pw" className="block text-xs font-semibold text-text-secondary mb-1.5">
                New Password
              </label>
              <input
                id="sec-new-pw"
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Minimum 8 characters"
                className="bank-input w-full px-3.5 py-2.5 text-sm"
              />
            </div>

            <div>
              <label htmlFor="sec-conf-pw" className="block text-xs font-semibold text-text-secondary mb-1.5">
                Confirm New Password
              </label>
              <input
                id="sec-conf-pw"
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter new password"
                className="bank-input w-full px-3.5 py-2.5 text-sm"
              />
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
            <p className="text-xs text-text-secondary">
              {isDemoMode
                ? 'Password updates require live Supabase Authentication.'
                : 'Updates your Supabase Auth credential immediately.'}
            </p>
            <button
              type="submit"
              disabled={passwordBusy}
              className="w-full sm:w-auto px-4 py-2 rounded-xl border border-border bg-bg-elevated hover:bg-bg-hover text-xs font-semibold text-text-primary transition-colors disabled:opacity-50 shrink-0"
            >
              {passwordBusy ? 'Updating...' : 'Update Password'}
            </button>
          </div>
        </form>
      </section>

      <SupabaseSetupModal isOpen={showSetupModal} onClose={() => setShowSetupModal(false)} />

      <ResetDataModal
        isOpen={Boolean(activeResetScope)}
        scope={activeResetScope}
        onClose={() => setActiveResetScope(null)}
        onConfirm={handleExecuteReset}
        loading={resetting}
        counts={{
          transactions: transactions.length,
          budgets: budgets.length,
          savingsGoals: savingsGoals.length,
          savingsContributions: savingsContributions.length,
          recurringPayments: recurringPayments.length,
        }}
      />

      <ConfirmDialog
        isOpen={confirmResetOpen}
        onClose={() => setConfirmResetOpen(false)}
        onConfirm={() => {
          resetSandboxData();
          setConfirmResetOpen(false);
        }}
        title="Reset Preview Sandbox Data"
        description="Restore all sample transactions, budgets, savings goals, and recurring payments to their initial state?"
        confirmLabel="Reset Sandbox"
        variant="warning"
      />
    </div>
  );
};
