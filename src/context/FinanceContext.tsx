import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';
import { useToast } from '@/context/ToastContext';
import { resetDemoState } from '@/services/demoData';
import { financeService } from '@/services/financeService';
import type {
  AppNotification,
  Budget,
  BudgetInput,
  CurrencyCode,
  DateFormatOption,
  RecurringPayment,
  RecurringPaymentInput,
  ResetResult,
  ResetScope,
  SavingsContribution,
  SavingsContributionInput,
  SavingsGoal,
  SavingsGoalInput,
  Transaction,
  TransactionInput,
  UserProfile,
} from '@/types';
import { advanceRecurringDate, toIsoDate } from '@/utils/format';
import { buildNotifications } from '@/utils/finance';
import { getErrorMessage } from '@/utils/errors';

export type QuickActionModalType = 'expense' | 'income' | 'budget' | 'goal' | null;

interface FinanceContextValue {
  profile: UserProfile | null;
  transactions: Transaction[];
  budgets: Budget[];
  savingsGoals: SavingsGoal[];
  savingsContributions: SavingsContribution[];
  recurringPayments: RecurringPayment[];
  notifications: AppNotification[];
  currency: CurrencyCode;
  dateFormat: DateFormatOption;
  loading: boolean;
  resetting: boolean;
  error: string | null;
  globalSearch: string;
  setGlobalSearch: (query: string) => void;
  quickModal: QuickActionModalType;
  setQuickModal: (modal: QuickActionModalType) => void;
  refreshData: () => Promise<void>;
  saveProfile: (updates: Partial<UserProfile>) => Promise<UserProfile>;
  addTransaction: (input: TransactionInput) => Promise<Transaction>;
  editTransaction: (id: string, input: TransactionInput) => Promise<Transaction>;
  removeTransaction: (id: string) => Promise<void>;
  saveBudget: (input: BudgetInput, existingId?: string) => Promise<Budget>;
  removeBudget: (id: string) => Promise<void>;
  addSavingsGoal: (input: SavingsGoalInput) => Promise<SavingsGoal>;
  editSavingsGoal: (id: string, input: SavingsGoalInput) => Promise<SavingsGoal>;
  removeSavingsGoal: (id: string) => Promise<void>;
  contributeToGoal: (input: SavingsContributionInput) => Promise<void>;
  addRecurringPayment: (input: RecurringPaymentInput) => Promise<RecurringPayment>;
  editRecurringPayment: (id: string, input: Partial<RecurringPaymentInput>) => Promise<RecurringPayment>;
  toggleRecurringActive: (item: RecurringPayment) => Promise<void>;
  recordRecurringAsTransaction: (item: RecurringPayment) => Promise<void>;
  removeRecurringPayment: (id: string) => Promise<void>;
  resetData: (scope: ResetScope) => Promise<ResetResult>;
  resetSandboxData: () => void;
}

const FinanceContext = createContext<FinanceContextValue | undefined>(undefined);

export const FinanceProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, isDemoMode } = useAuth();
  const { setTheme } = useTheme();
  const { showToast } = useToast();

  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [savingsGoals, setSavingsGoals] = useState<SavingsGoal[]>([]);
  const [savingsContributions, setSavingsContributions] = useState<SavingsContribution[]>([]);
  const [recurringPayments, setRecurringPayments] = useState<RecurringPayment[]>([]);
  const [loading, setLoading] = useState(false);
  const [resetting, setResetting] = useState(false);
  const resetInFlightRef = useRef(false);
  const [error, setError] = useState<string | null>(null);
  const [globalSearch, setGlobalSearch] = useState('');
  const [quickModal, setQuickModal] = useState<QuickActionModalType>(null);

  const refreshData = useCallback(async () => {
    if (!user) {
      setProfile(null);
      setTransactions([]);
      setBudgets([]);
      setSavingsGoals([]);
      setSavingsContributions([]);
      setRecurringPayments([]);
      setError(null);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const data = await financeService.fetchAllUserData(user.id, isDemoMode, user.email);
      setProfile(data.profile);
      setTransactions(data.transactions);
      setBudgets(data.budgets);
      setSavingsGoals(data.savingsGoals);
      setSavingsContributions(data.savingsContributions);
      setRecurringPayments(data.recurringPayments);
      if (data.profile?.theme_preference && !localStorage.getItem('spendly_theme')) {
        setTheme(data.profile.theme_preference);
      }
    } catch (err) {
      const message = getErrorMessage(err, 'Unable to load financial data.');
      setError(message);
      showToast({
        title: 'Supabase sync error',
        description: message,
        variant: 'error',
      });
    } finally {
      setLoading(false);
    }
  }, [user, isDemoMode, setTheme, showToast]);

  useEffect(() => {
    void refreshData();
  }, [refreshData]);

  const currency: CurrencyCode = profile?.currency ?? 'INR';
  const dateFormat: DateFormatOption = profile?.date_format ?? 'DD/MM/YYYY';

  const saveProfile = useCallback(
    async (updates: Partial<UserProfile>) => {
      if (!user) throw new Error('Not authenticated');
      const updated = await financeService.updateProfile(user.id, updates, isDemoMode);
      setProfile(updated);
      return updated;
    },
    [user, isDemoMode]
  );

  const addTransaction = useCallback(
    async (input: TransactionInput) => {
      if (!user) throw new Error('Not authenticated');
      const created = await financeService.createTransaction(user.id, input, isDemoMode);
      setError(null);
      setTransactions((prev) =>
        [created, ...prev].sort(
          (a, b) => b.date.localeCompare(a.date) || b.created_at.localeCompare(a.created_at)
        )
      );
      return created;
    },
    [user, isDemoMode]
  );

  const editTransaction = useCallback(
    async (id: string, input: TransactionInput) => {
      if (!user) throw new Error('Not authenticated');
      const updated = await financeService.updateTransaction(user.id, id, input, isDemoMode);
      setError(null);
      setTransactions((prev) =>
        prev
          .map((item) => (item.id === id ? updated : item))
          .sort(
            (a, b) => b.date.localeCompare(a.date) || b.created_at.localeCompare(a.created_at)
          )
      );
      return updated;
    },
    [user, isDemoMode]
  );

  const removeTransaction = useCallback(
    async (id: string) => {
      if (!user) throw new Error('Not authenticated');
      await financeService.deleteTransaction(user.id, id, isDemoMode);
      setTransactions((prev) => prev.filter((item) => item.id !== id));
    },
    [user, isDemoMode]
  );

  const saveBudget = useCallback(
    async (input: BudgetInput, existingId?: string) => {
      if (!user) throw new Error('Not authenticated');
      const saved = await financeService.upsertBudget(user.id, input, isDemoMode, existingId);
      setBudgets((prev) => {
        const idx = prev.findIndex(
          (b) =>
            b.id === saved.id ||
            (b.category === saved.category && b.month === saved.month && b.year === saved.year)
        );
        if (idx >= 0) {
          const next = [...prev];
          next[idx] = saved;
          return next;
        }
        return [saved, ...prev];
      });
      return saved;
    },
    [user, isDemoMode]
  );

  const removeBudget = useCallback(
    async (id: string) => {
      if (!user) throw new Error('Not authenticated');
      await financeService.deleteBudget(user.id, id, isDemoMode);
      setBudgets((prev) => prev.filter((b) => b.id !== id));
    },
    [user, isDemoMode]
  );

  const addSavingsGoal = useCallback(
    async (input: SavingsGoalInput) => {
      if (!user) throw new Error('Not authenticated');
      const created = await financeService.createSavingsGoal(user.id, input, isDemoMode);
      setSavingsGoals((prev) => [created, ...prev]);
      return created;
    },
    [user, isDemoMode]
  );

  const editSavingsGoal = useCallback(
    async (id: string, input: SavingsGoalInput) => {
      if (!user) throw new Error('Not authenticated');
      const updated = await financeService.updateSavingsGoal(user.id, id, input, isDemoMode);
      setSavingsGoals((prev) => prev.map((g) => (g.id === id ? updated : g)));
      return updated;
    },
    [user, isDemoMode]
  );

  const removeSavingsGoal = useCallback(
    async (id: string) => {
      if (!user) throw new Error('Not authenticated');
      await financeService.deleteSavingsGoal(user.id, id, isDemoMode);
      setSavingsGoals((prev) => prev.filter((g) => g.id !== id));
      setSavingsContributions((prev) => prev.filter((c) => c.goal_id !== id));
    },
    [user, isDemoMode]
  );

  const contributeToGoal = useCallback(
    async (input: SavingsContributionInput) => {
      if (!user) throw new Error('Not authenticated');
      const { contribution, updatedGoal } = await financeService.addSavingsContribution(
        user.id,
        input,
        isDemoMode
      );
      setSavingsContributions((prev) => [contribution, ...prev]);
      setSavingsGoals((prev) => prev.map((g) => (g.id === updatedGoal.id ? updatedGoal : g)));
    },
    [user, isDemoMode]
  );

  const addRecurringPayment = useCallback(
    async (input: RecurringPaymentInput) => {
      if (!user) throw new Error('Not authenticated');
      const created = await financeService.createRecurringPayment(user.id, input, isDemoMode);
      setRecurringPayments((prev) =>
        [...prev, created].sort((a, b) => a.next_payment_date.localeCompare(b.next_payment_date))
      );
      return created;
    },
    [user, isDemoMode]
  );

  const editRecurringPayment = useCallback(
    async (id: string, input: Partial<RecurringPaymentInput>) => {
      if (!user) throw new Error('Not authenticated');
      const updated = await financeService.updateRecurringPayment(user.id, id, input, isDemoMode);
      setRecurringPayments((prev) =>
        prev
          .map((r) => (r.id === id ? updated : r))
          .sort((a, b) => a.next_payment_date.localeCompare(b.next_payment_date))
      );
      return updated;
    },
    [user, isDemoMode]
  );

  const toggleRecurringActive = useCallback(
    async (item: RecurringPayment) => {
      await editRecurringPayment(item.id, { is_active: !item.is_active });
    },
    [editRecurringPayment]
  );

  const recordRecurringAsTransaction = useCallback(
    async (item: RecurringPayment) => {
      await addTransaction({
        title: item.title,
        amount: item.amount,
        type: item.type,
        category: item.category,
        date: toIsoDate(),
        payment_method: item.payment_method,
        notes: item.notes ? `${item.notes} (Recurring)` : 'Recorded from recurring schedule',
      });
      const nextDate = advanceRecurringDate(item.next_payment_date, item.frequency);
      await editRecurringPayment(item.id, { next_payment_date: nextDate });
    },
    [addTransaction, editRecurringPayment]
  );

  const removeRecurringPayment = useCallback(
    async (id: string) => {
      if (!user) throw new Error('Not authenticated');
      await financeService.deleteRecurringPayment(user.id, id, isDemoMode);
      setRecurringPayments((prev) => prev.filter((r) => r.id !== id));
    },
    [user, isDemoMode]
  );

  const resetData = useCallback(
    async (scope: ResetScope): Promise<ResetResult> => {
      if (!user) throw new Error('Not authenticated');
      if (resetInFlightRef.current) {
        throw new Error('A reset operation is already in progress.');
      }

      resetInFlightRef.current = true;
      setResetting(true);
      setError(null);

      try {
        const result = await financeService.resetUserData(user.id, scope, isDemoMode);

        // Immediately zero local state before re-syncing from Supabase
        setTransactions([]);
        if (scope === 'financial_data' || scope === 'start_fresh') {
          setBudgets([]);
          setSavingsGoals([]);
          setSavingsContributions([]);
          setRecurringPayments([]);
          setProfile((prev) =>
            prev ? { ...prev, opening_balance: 0, monthly_income_target: 0 } : prev
          );
        }
        if (scope === 'start_fresh') {
          setGlobalSearch('');
          setQuickModal(null);
        }

        // Re-fetch authoritative user data from Supabase
        await refreshData();
        return result;
      } finally {
        resetInFlightRef.current = false;
        setResetting(false);
      }
    },
    [user, isDemoMode, refreshData]
  );

  const resetSandboxData = useCallback(() => {
    const fresh = resetDemoState();
    setProfile(fresh.profile);
    setTransactions(fresh.transactions);
    setBudgets(fresh.budgets);
    setSavingsGoals(fresh.savingsGoals);
    setSavingsContributions(fresh.savingsContributions);
    setRecurringPayments(fresh.recurringPayments);
    showToast({
      title: 'Preview data reset',
      description: 'Restored sample Midnight Banking financial records.',
      variant: 'info',
    });
  }, [showToast]);

  const notifications = useMemo(
    () =>
      buildNotifications(transactions, budgets, savingsGoals, recurringPayments, currency),
    [transactions, budgets, savingsGoals, recurringPayments, currency]
  );

  const value = useMemo<FinanceContextValue>(
    () => ({
      profile,
      transactions,
      budgets,
      savingsGoals,
      savingsContributions,
      recurringPayments,
      notifications,
      currency,
      dateFormat,
      loading,
      resetting,
      error,
      globalSearch,
      setGlobalSearch,
      quickModal,
      setQuickModal,
      refreshData,
      saveProfile,
      addTransaction,
      editTransaction,
      removeTransaction,
      saveBudget,
      removeBudget,
      addSavingsGoal,
      editSavingsGoal,
      removeSavingsGoal,
      contributeToGoal,
      addRecurringPayment,
      editRecurringPayment,
      toggleRecurringActive,
      recordRecurringAsTransaction,
      removeRecurringPayment,
      resetData,
      resetSandboxData,
    }),
    [
      profile,
      transactions,
      budgets,
      savingsGoals,
      savingsContributions,
      recurringPayments,
      notifications,
      currency,
      dateFormat,
      loading,
      resetting,
      error,
      globalSearch,
      quickModal,
      refreshData,
      saveProfile,
      addTransaction,
      editTransaction,
      removeTransaction,
      saveBudget,
      removeBudget,
      addSavingsGoal,
      editSavingsGoal,
      removeSavingsGoal,
      contributeToGoal,
      addRecurringPayment,
      editRecurringPayment,
      toggleRecurringActive,
      recordRecurringAsTransaction,
      removeRecurringPayment,
      resetData,
      resetSandboxData,
    ]
  );

  return <FinanceContext.Provider value={value}>{children}</FinanceContext.Provider>;
};

export function useFinance(): FinanceContextValue {
  const ctx = useContext(FinanceContext);
  if (!ctx) {
    throw new Error('useFinance must be used within a FinanceProvider');
  }
  return ctx;
}
