import { supabase } from '@/lib/supabase';
import {
  loadDemoState,
  saveDemoState,
} from '@/services/demoData';
import { toAppError } from '@/utils/errors';
import type {
  Budget,
  BudgetInput,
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

function uid(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `id-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

async function requireSupabaseUserId(expectedUserId?: string): Promise<string> {
  if (!supabase) {
    throw new Error('Supabase client is not configured.');
  }
  const { data, error } = await supabase.auth.getSession();
  if (error) {
    throw toAppError(error, 'auth.getSession');
  }
  const activeUserId = data.session?.user?.id;
  if (!activeUserId) {
    throw new Error('Your authentication session has expired or is missing. Please sign in again.');
  }
  if (expectedUserId && activeUserId !== expectedUserId) {
    throw new Error(
      'Active Supabase session does not match the signed-in account. Please refresh and try again.'
    );
  }
  return activeUserId;
}

function normalizeTransaction(row: Record<string, unknown>): Transaction {
  return {
    id: String(row.id),
    user_id: String(row.user_id),
    title: String(row.title ?? ''),
    amount: Number(row.amount ?? 0),
    type: row.type === 'income' ? 'income' : 'expense',
    category: String(row.category ?? 'Other'),
    date: String(row.date ?? '').slice(0, 10),
    payment_method: String(row.payment_method ?? 'UPI'),
    notes: String(row.notes ?? ''),
    created_at: String(row.created_at ?? new Date().toISOString()),
    updated_at: String(row.updated_at ?? new Date().toISOString()),
  };
}

function normalizeBudget(row: Record<string, unknown>): Budget {
  return {
    id: String(row.id),
    user_id: String(row.user_id),
    category: String(row.category ?? 'Overall'),
    amount: Number(row.amount ?? 0),
    month: Number(row.month ?? 1),
    year: Number(row.year ?? new Date().getFullYear()),
    notes: String(row.notes ?? ''),
    created_at: String(row.created_at ?? new Date().toISOString()),
    updated_at: String(row.updated_at ?? new Date().toISOString()),
  };
}

function normalizeGoal(row: Record<string, unknown>): SavingsGoal {
  const target = Number(row.target_amount ?? 0);
  const current = Number(row.current_amount ?? 0);
  return {
    id: String(row.id),
    user_id: String(row.user_id),
    title: String(row.title ?? ''),
    target_amount: target,
    current_amount: current,
    target_date: row.target_date ? String(row.target_date).slice(0, 10) : null,
    category: String(row.category ?? 'Wealth Reserve'),
    status: row.status === 'completed' || current >= target ? 'completed' : 'active',
    notes: String(row.notes ?? ''),
    created_at: String(row.created_at ?? new Date().toISOString()),
    updated_at: String(row.updated_at ?? new Date().toISOString()),
  };
}

function normalizeContribution(row: Record<string, unknown>): SavingsContribution {
  return {
    id: String(row.id),
    user_id: String(row.user_id),
    goal_id: String(row.goal_id),
    amount: Number(row.amount ?? 0),
    date: String(row.date ?? '').slice(0, 10),
    notes: String(row.notes ?? ''),
    created_at: String(row.created_at ?? new Date().toISOString()),
  };
}

function normalizeRecurring(row: Record<string, unknown>): RecurringPayment {
  return {
    id: String(row.id),
    user_id: String(row.user_id),
    title: String(row.title ?? ''),
    amount: Number(row.amount ?? 0),
    type: row.type === 'income' ? 'income' : 'expense',
    category: String(row.category ?? 'Other'),
    frequency:
      row.frequency === 'weekly' || row.frequency === 'yearly' ? row.frequency : 'monthly',
    next_payment_date: String(row.next_payment_date ?? '').slice(0, 10),
    payment_method: String(row.payment_method ?? 'UPI'),
    is_active: Boolean(row.is_active),
    notes: String(row.notes ?? ''),
    created_at: String(row.created_at ?? new Date().toISOString()),
    updated_at: String(row.updated_at ?? new Date().toISOString()),
  };
}

function normalizeProfile(row: Record<string, unknown>): UserProfile {
  return {
    id: String(row.id),
    full_name: String(row.full_name ?? ''),
    email: String(row.email ?? ''),
    avatar_url: row.avatar_url ? String(row.avatar_url) : null,
    currency: (row.currency as UserProfile['currency']) || 'INR',
    theme_preference: row.theme_preference === 'light' ? 'light' : 'dark',
    opening_balance: Number(row.opening_balance ?? 0),
    monthly_income_target: Number(row.monthly_income_target ?? 0),
    date_format: (row.date_format as UserProfile['date_format']) || 'DD/MM/YYYY',
    default_payment_method: String(row.default_payment_method ?? 'UPI'),
    created_at: String(row.created_at ?? new Date().toISOString()),
    updated_at: String(row.updated_at ?? new Date().toISOString()),
  };
}

export const financeService = {
  async fetchAllUserData(userId: string, isDemoMode: boolean, fallbackEmail = '') {
    if (isDemoMode || !supabase) {
      const state = loadDemoState();
      return {
        profile: state.profile,
        transactions: state.transactions,
        budgets: state.budgets,
        savingsGoals: state.savingsGoals,
        savingsContributions: state.savingsContributions,
        recurringPayments: state.recurringPayments,
      };
    }

    const activeUserId = await requireSupabaseUserId(userId);

    const [profileRes, txRes, budgetRes, goalRes, contribRes, recRes] = await Promise.all([
      supabase.from('profiles').select('*').eq('id', activeUserId).maybeSingle(),
      supabase
        .from('transactions')
        .select('*')
        .eq('user_id', activeUserId)
        .order('date', { ascending: false })
        .order('created_at', { ascending: false }),
      supabase
        .from('budgets')
        .select('*')
        .eq('user_id', activeUserId)
        .order('year', { ascending: false })
        .order('month', { ascending: false }),
      supabase
        .from('savings_goals')
        .select('*')
        .eq('user_id', activeUserId)
        .order('created_at', { ascending: false }),
      supabase
        .from('savings_contributions')
        .select('*')
        .eq('user_id', activeUserId)
        .order('date', { ascending: false }),
      supabase
        .from('recurring_payments')
        .select('*')
        .eq('user_id', activeUserId)
        .order('next_payment_date', { ascending: true }),
    ]);

    if (profileRes.error) throw toAppError(profileRes.error, 'profiles.select');
    if (txRes.error) throw toAppError(txRes.error, 'transactions.select');
    if (budgetRes.error) throw toAppError(budgetRes.error, 'budgets.select');
    if (goalRes.error) throw toAppError(goalRes.error, 'savings_goals.select');
    if (contribRes.error) throw toAppError(contribRes.error, 'savings_contributions.select');
    if (recRes.error) throw toAppError(recRes.error, 'recurring_payments.select');

    let profile: UserProfile;
    if (profileRes.data) {
      profile = normalizeProfile(profileRes.data as Record<string, unknown>);
    } else {
      // Ensure profile row exists if user signed up before trigger ran
      const created = {
        id: activeUserId,
        full_name: fallbackEmail.split('@')[0] || 'Account Holder',
        email: fallbackEmail,
        currency: 'INR',
        theme_preference: 'dark',
        opening_balance: 0,
        monthly_income_target: 0,
        date_format: 'DD/MM/YYYY',
        default_payment_method: 'UPI',
      };
      const { data: insertedProfile, error: upsertErr } = await supabase
        .from('profiles')
        .upsert(created, { onConflict: 'id' })
        .select()
        .single();
      if (upsertErr) throw toAppError(upsertErr, 'profiles.upsert');
      profile = normalizeProfile(insertedProfile as Record<string, unknown>);
    }

    return {
      profile,
      transactions: (txRes.data ?? []).map((r) => normalizeTransaction(r as Record<string, unknown>)),
      budgets: (budgetRes.data ?? []).map((r) => normalizeBudget(r as Record<string, unknown>)),
      savingsGoals: (goalRes.data ?? []).map((r) => normalizeGoal(r as Record<string, unknown>)),
      savingsContributions: (contribRes.data ?? []).map((r) =>
        normalizeContribution(r as Record<string, unknown>)
      ),
      recurringPayments: (recRes.data ?? []).map((r) =>
        normalizeRecurring(r as Record<string, unknown>)
      ),
    };
  },

  async updateProfile(
    userId: string,
    updates: Partial<UserProfile>,
    isDemoMode: boolean
  ): Promise<UserProfile> {
    if (isDemoMode || !supabase) {
      const state = loadDemoState();
      const updated: UserProfile = {
        ...state.profile,
        ...updates,
        updated_at: new Date().toISOString(),
      };
      saveDemoState({ ...state, profile: updated });
      return updated;
    }

    const activeUserId = await requireSupabaseUserId(userId);

    const { data, error } = await supabase
      .from('profiles')
      .update({
        full_name: updates.full_name,
        currency: updates.currency,
        theme_preference: updates.theme_preference,
        opening_balance: updates.opening_balance,
        monthly_income_target: updates.monthly_income_target,
        date_format: updates.date_format,
        default_payment_method: updates.default_payment_method,
      })
      .eq('id', activeUserId)
      .select()
      .single();

    if (error) throw toAppError(error, 'profiles.update');
    return normalizeProfile(data as Record<string, unknown>);
  },

  async createTransaction(
    userId: string,
    input: TransactionInput,
    isDemoMode: boolean
  ): Promise<Transaction> {
    if (isDemoMode || !supabase) {
      const state = loadDemoState();
      const now = new Date().toISOString();
      const item: Transaction = {
        id: uid(),
        user_id: userId,
        title: input.title.trim(),
        amount: Number(input.amount),
        type: input.type,
        category: input.category,
        date: input.date,
        payment_method: input.payment_method,
        notes: input.notes?.trim() ?? '',
        created_at: now,
        updated_at: now,
      };
      saveDemoState({ ...state, transactions: [item, ...state.transactions] });
      return item;
    }

    const activeUserId = await requireSupabaseUserId(userId);

    const { data, error } = await supabase
      .from('transactions')
      .insert({
        user_id: activeUserId,
        title: input.title.trim(),
        amount: Number(input.amount),
        type: input.type,
        category: input.category,
        date: input.date,
        payment_method: input.payment_method,
        notes: input.notes?.trim() ?? '',
      })
      .select()
      .single();

    if (error) throw toAppError(error, 'transactions.insert');
    return normalizeTransaction(data as Record<string, unknown>);
  },

  async updateTransaction(
    userId: string,
    id: string,
    input: TransactionInput,
    isDemoMode: boolean
  ): Promise<Transaction> {
    if (isDemoMode || !supabase) {
      const state = loadDemoState();
      const now = new Date().toISOString();
      let updatedItem: Transaction | null = null;
      const nextList = state.transactions.map((tx) => {
        if (tx.id !== id) return tx;
        updatedItem = {
          ...tx,
          title: input.title.trim(),
          amount: Number(input.amount),
          type: input.type,
          category: input.category,
          date: input.date,
          payment_method: input.payment_method,
          notes: input.notes?.trim() ?? '',
          updated_at: now,
        };
        return updatedItem;
      });
      if (!updatedItem) throw new Error('Transaction not found');
      saveDemoState({ ...state, transactions: nextList });
      return updatedItem;
    }

    const activeUserId = await requireSupabaseUserId(userId);

    const { data, error } = await supabase
      .from('transactions')
      .update({
        title: input.title.trim(),
        amount: Number(input.amount),
        type: input.type,
        category: input.category,
        date: input.date,
        payment_method: input.payment_method,
        notes: input.notes?.trim() ?? '',
      })
      .eq('id', id)
      .eq('user_id', activeUserId)
      .select()
      .single();

    if (error) throw toAppError(error, 'transactions.update');
    return normalizeTransaction(data as Record<string, unknown>);
  },

  async deleteTransaction(userId: string, id: string, isDemoMode: boolean): Promise<void> {
    if (isDemoMode || !supabase) {
      const state = loadDemoState();
      saveDemoState({
        ...state,
        transactions: state.transactions.filter((tx) => tx.id !== id),
      });
      return;
    }

    const activeUserId = await requireSupabaseUserId(userId);

    const { error } = await supabase
      .from('transactions')
      .delete()
      .eq('id', id)
      .eq('user_id', activeUserId);
    if (error) throw toAppError(error, 'transactions.delete');
  },

  async upsertBudget(
    userId: string,
    input: BudgetInput,
    isDemoMode: boolean,
    existingId?: string
  ): Promise<Budget> {
    if (isDemoMode || !supabase) {
      const state = loadDemoState();
      const now = new Date().toISOString();
      const matchIndex = state.budgets.findIndex(
        (b) =>
          b.id === existingId ||
          (b.category === input.category && b.month === input.month && b.year === input.year)
      );
      if (matchIndex >= 0) {
        const updated: Budget = {
          ...state.budgets[matchIndex],
          category: input.category,
          amount: Number(input.amount),
          month: input.month,
          year: input.year,
          notes: input.notes?.trim() ?? '',
          updated_at: now,
        };
        const nextBudgets = [...state.budgets];
        nextBudgets[matchIndex] = updated;
        saveDemoState({ ...state, budgets: nextBudgets });
        return updated;
      }
      const created: Budget = {
        id: uid(),
        user_id: userId,
        category: input.category,
        amount: Number(input.amount),
        month: input.month,
        year: input.year,
        notes: input.notes?.trim() ?? '',
        created_at: now,
        updated_at: now,
      };
      saveDemoState({ ...state, budgets: [created, ...state.budgets] });
      return created;
    }

    const activeUserId = await requireSupabaseUserId(userId);

    if (existingId) {
      const { data, error } = await supabase
        .from('budgets')
        .update({
          category: input.category,
          amount: Number(input.amount),
          month: input.month,
          year: input.year,
          notes: input.notes?.trim() ?? '',
        })
        .eq('id', existingId)
        .eq('user_id', activeUserId)
        .select()
        .single();
      if (error) throw toAppError(error, 'budgets.update');
      return normalizeBudget(data as Record<string, unknown>);
    }

    const { data, error } = await supabase
      .from('budgets')
      .upsert(
        {
          user_id: activeUserId,
          category: input.category,
          amount: Number(input.amount),
          month: input.month,
          year: input.year,
          notes: input.notes?.trim() ?? '',
        },
        { onConflict: 'user_id,category,month,year' }
      )
      .select()
      .single();

    if (error) throw toAppError(error, 'budgets.upsert');
    return normalizeBudget(data as Record<string, unknown>);
  },

  async deleteBudget(userId: string, id: string, isDemoMode: boolean): Promise<void> {
    if (isDemoMode || !supabase) {
      const state = loadDemoState();
      saveDemoState({ ...state, budgets: state.budgets.filter((b) => b.id !== id) });
      return;
    }
    const activeUserId = await requireSupabaseUserId(userId);
    const { error } = await supabase.from('budgets').delete().eq('id', id).eq('user_id', activeUserId);
    if (error) throw toAppError(error, 'budgets.delete');
  },

  async createSavingsGoal(
    userId: string,
    input: SavingsGoalInput,
    isDemoMode: boolean
  ): Promise<SavingsGoal> {
    const target = Number(input.target_amount);
    const current = Number(input.current_amount ?? 0);
    const status = current >= target ? 'completed' : 'active';

    if (isDemoMode || !supabase) {
      const state = loadDemoState();
      const now = new Date().toISOString();
      const goal: SavingsGoal = {
        id: uid(),
        user_id: userId,
        title: input.title.trim(),
        target_amount: target,
        current_amount: current,
        target_date: input.target_date || null,
        category: input.category?.trim() || 'Wealth Reserve',
        status,
        notes: input.notes?.trim() ?? '',
        created_at: now,
        updated_at: now,
      };
      saveDemoState({ ...state, savingsGoals: [goal, ...state.savingsGoals] });
      return goal;
    }

    const activeUserId = await requireSupabaseUserId(userId);

    const { data, error } = await supabase
      .from('savings_goals')
      .insert({
        user_id: activeUserId,
        title: input.title.trim(),
        target_amount: target,
        current_amount: current,
        target_date: input.target_date || null,
        category: input.category?.trim() || 'Wealth Reserve',
        status,
        notes: input.notes?.trim() ?? '',
      })
      .select()
      .single();

    if (error) throw toAppError(error, 'savings_goals.insert');
    return normalizeGoal(data as Record<string, unknown>);
  },

  async updateSavingsGoal(
    userId: string,
    id: string,
    input: SavingsGoalInput,
    isDemoMode: boolean
  ): Promise<SavingsGoal> {
    const target = Number(input.target_amount);

    if (isDemoMode || !supabase) {
      const state = loadDemoState();
      const now = new Date().toISOString();
      let updated: SavingsGoal | null = null;
      const next = state.savingsGoals.map((g) => {
        if (g.id !== id) return g;
        const curr = input.current_amount !== undefined ? Number(input.current_amount) : g.current_amount;
        updated = {
          ...g,
          title: input.title.trim(),
          target_amount: target,
          current_amount: curr,
          target_date: input.target_date || null,
          category: input.category?.trim() || g.category,
          status: curr >= target ? 'completed' : 'active',
          notes: input.notes?.trim() ?? '',
          updated_at: now,
        };
        return updated;
      });
      if (!updated) throw new Error('Savings goal not found');
      saveDemoState({ ...state, savingsGoals: next });
      return updated;
    }

    const activeUserId = await requireSupabaseUserId(userId);

    const { data: existing, error: fetchErr } = await supabase
      .from('savings_goals')
      .select('current_amount')
      .eq('id', id)
      .eq('user_id', activeUserId)
      .single();
    if (fetchErr) throw toAppError(fetchErr, 'savings_goals.select');

    const currentAmount =
      input.current_amount !== undefined
        ? Number(input.current_amount)
        : Number((existing as { current_amount: number }).current_amount ?? 0);

    const { data, error } = await supabase
      .from('savings_goals')
      .update({
        title: input.title.trim(),
        target_amount: target,
        current_amount: currentAmount,
        target_date: input.target_date || null,
        category: input.category?.trim() || 'Wealth Reserve',
        status: currentAmount >= target ? 'completed' : 'active',
        notes: input.notes?.trim() ?? '',
      })
      .eq('id', id)
      .eq('user_id', activeUserId)
      .select()
      .single();

    if (error) throw toAppError(error, 'savings_goals.update');
    return normalizeGoal(data as Record<string, unknown>);
  },

  async deleteSavingsGoal(userId: string, id: string, isDemoMode: boolean): Promise<void> {
    if (isDemoMode || !supabase) {
      const state = loadDemoState();
      saveDemoState({
        ...state,
        savingsGoals: state.savingsGoals.filter((g) => g.id !== id),
        savingsContributions: state.savingsContributions.filter((c) => c.goal_id !== id),
      });
      return;
    }

    const activeUserId = await requireSupabaseUserId(userId);
    const { error } = await supabase
      .from('savings_goals')
      .delete()
      .eq('id', id)
      .eq('user_id', activeUserId);
    if (error) throw toAppError(error, 'savings_goals.delete');
  },

  async addSavingsContribution(
    userId: string,
    input: SavingsContributionInput,
    isDemoMode: boolean
  ): Promise<{ contribution: SavingsContribution; updatedGoal: SavingsGoal }> {
    const amount = Number(input.amount);

    if (isDemoMode || !supabase) {
      const state = loadDemoState();
      const now = new Date().toISOString();
      const contribution: SavingsContribution = {
        id: uid(),
        user_id: userId,
        goal_id: input.goal_id,
        amount,
        date: input.date,
        notes: input.notes?.trim() ?? '',
        created_at: now,
      };
      let updatedGoal: SavingsGoal | null = null;
      const nextGoals = state.savingsGoals.map((g) => {
        if (g.id !== input.goal_id) return g;
        const nextAmount = g.current_amount + amount;
        updatedGoal = {
          ...g,
          current_amount: nextAmount,
          status: nextAmount >= g.target_amount ? 'completed' : 'active',
          updated_at: now,
        };
        return updatedGoal;
      });
      if (!updatedGoal) throw new Error('Savings goal not found');
      saveDemoState({
        ...state,
        savingsGoals: nextGoals,
        savingsContributions: [contribution, ...state.savingsContributions],
      });
      return { contribution, updatedGoal };
    }

    const activeUserId = await requireSupabaseUserId(userId);

    const { data: contribData, error: contribError } = await supabase
      .from('savings_contributions')
      .insert({
        user_id: activeUserId,
        goal_id: input.goal_id,
        amount,
        date: input.date,
        notes: input.notes?.trim() ?? '',
      })
      .select()
      .single();

    if (contribError) throw toAppError(contribError, 'savings_contributions.insert');

    // Fetch updated goal (synced via PostgreSQL trigger trg_sync_savings_goal_insert)
    const { data: goalData, error: goalError } = await supabase
      .from('savings_goals')
      .select('*')
      .eq('id', input.goal_id)
      .eq('user_id', activeUserId)
      .single();

    if (goalError) throw toAppError(goalError, 'savings_goals.select');

    return {
      contribution: normalizeContribution(contribData as Record<string, unknown>),
      updatedGoal: normalizeGoal(goalData as Record<string, unknown>),
    };
  },

  async createRecurringPayment(
    userId: string,
    input: RecurringPaymentInput,
    isDemoMode: boolean
  ): Promise<RecurringPayment> {
    if (isDemoMode || !supabase) {
      const state = loadDemoState();
      const now = new Date().toISOString();
      const item: RecurringPayment = {
        id: uid(),
        user_id: userId,
        title: input.title.trim(),
        amount: Number(input.amount),
        type: input.type,
        category: input.category,
        frequency: input.frequency,
        next_payment_date: input.next_payment_date,
        payment_method: input.payment_method,
        is_active: input.is_active,
        notes: input.notes?.trim() ?? '',
        created_at: now,
        updated_at: now,
      };
      saveDemoState({ ...state, recurringPayments: [item, ...state.recurringPayments] });
      return item;
    }

    const activeUserId = await requireSupabaseUserId(userId);

    const { data, error } = await supabase
      .from('recurring_payments')
      .insert({
        user_id: activeUserId,
        title: input.title.trim(),
        amount: Number(input.amount),
        type: input.type,
        category: input.category,
        frequency: input.frequency,
        next_payment_date: input.next_payment_date,
        payment_method: input.payment_method,
        is_active: input.is_active,
        notes: input.notes?.trim() ?? '',
      })
      .select()
      .single();

    if (error) throw toAppError(error, 'recurring_payments.insert');
    return normalizeRecurring(data as Record<string, unknown>);
  },

  async updateRecurringPayment(
    userId: string,
    id: string,
    input: Partial<RecurringPaymentInput>,
    isDemoMode: boolean
  ): Promise<RecurringPayment> {
    if (isDemoMode || !supabase) {
      const state = loadDemoState();
      const now = new Date().toISOString();
      let updatedItem: RecurringPayment | null = null;
      const next = state.recurringPayments.map((r) => {
        if (r.id !== id) return r;
        updatedItem = {
          ...r,
          ...input,
          title: input.title !== undefined ? input.title.trim() : r.title,
          amount: input.amount !== undefined ? Number(input.amount) : r.amount,
          notes: input.notes !== undefined ? input.notes.trim() : r.notes,
          updated_at: now,
        };
        return updatedItem;
      });
      if (!updatedItem) throw new Error('Recurring payment not found');
      saveDemoState({ ...state, recurringPayments: next });
      return updatedItem;
    }

    const activeUserId = await requireSupabaseUserId(userId);

    const { data, error } = await supabase
      .from('recurring_payments')
      .update({
        ...(input.title !== undefined && { title: input.title.trim() }),
        ...(input.amount !== undefined && { amount: Number(input.amount) }),
        ...(input.type !== undefined && { type: input.type }),
        ...(input.category !== undefined && { category: input.category }),
        ...(input.frequency !== undefined && { frequency: input.frequency }),
        ...(input.next_payment_date !== undefined && {
          next_payment_date: input.next_payment_date,
        }),
        ...(input.payment_method !== undefined && { payment_method: input.payment_method }),
        ...(input.is_active !== undefined && { is_active: input.is_active }),
        ...(input.notes !== undefined && { notes: input.notes.trim() }),
      })
      .eq('id', id)
      .eq('user_id', activeUserId)
      .select()
      .single();

    if (error) throw toAppError(error, 'recurring_payments.update');
    return normalizeRecurring(data as Record<string, unknown>);
  },

  async deleteRecurringPayment(userId: string, id: string, isDemoMode: boolean): Promise<void> {
    if (isDemoMode || !supabase) {
      const state = loadDemoState();
      saveDemoState({
        ...state,
        recurringPayments: state.recurringPayments.filter((r) => r.id !== id),
      });
      return;
    }
    const activeUserId = await requireSupabaseUserId(userId);
    const { error } = await supabase
      .from('recurring_payments')
      .delete()
      .eq('id', id)
      .eq('user_id', activeUserId);
    if (error) throw toAppError(error, 'recurring_payments.delete');
  },

  async resetUserData(
    userId: string,
    scope: ResetScope,
    isDemoMode: boolean
  ): Promise<ResetResult> {
    if (isDemoMode || !supabase) {
      const state = loadDemoState();
      const txCount = state.transactions.length;
      const budgetCount = state.budgets.length;
      const goalCount = state.savingsGoals.length;
      const contribCount = state.savingsContributions.length;
      const recCount = state.recurringPayments.length;

      if (scope === 'transactions') {
        saveDemoState({
          ...state,
          transactions: [],
        });
        return {
          scope,
          deleted_transactions: txCount,
          deleted_budgets: 0,
          deleted_savings_goals: 0,
          deleted_savings_contributions: 0,
          deleted_recurring_payments: 0,
        };
      }

      saveDemoState({
        ...state,
        profile: {
          ...state.profile,
          opening_balance: 0,
          monthly_income_target: 0,
          updated_at: new Date().toISOString(),
        },
        transactions: [],
        budgets: [],
        savingsGoals: [],
        savingsContributions: [],
        recurringPayments: [],
      });

      return {
        scope,
        deleted_transactions: txCount,
        deleted_budgets: budgetCount,
        deleted_savings_goals: goalCount,
        deleted_savings_contributions: contribCount,
        deleted_recurring_payments: recCount,
      };
    }

    // Verify authenticated session & match user ID before calling atomic RPC
    await requireSupabaseUserId(userId);

    const { data, error } = await supabase.rpc('reset_user_financial_data', {
      p_scope: scope,
    });

    if (error) {
      throw toAppError(error, `rpc.reset_user_financial_data(${scope})`);
    }

    const payload = (data ?? {}) as Record<string, unknown>;
    return {
      scope,
      deleted_transactions: Number(payload.deleted_transactions ?? 0),
      deleted_budgets: Number(payload.deleted_budgets ?? 0),
      deleted_savings_goals: Number(payload.deleted_savings_goals ?? 0),
      deleted_savings_contributions: Number(payload.deleted_savings_contributions ?? 0),
      deleted_recurring_payments: Number(payload.deleted_recurring_payments ?? 0),
    };
  },
};
