-- ============================================================================
-- SPENDLY 2.0 — MIDNIGHT BANKING EDITION
-- Complete PostgreSQL + Supabase Schema, Indexes, Triggers & Row Level Security
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ----------------------------------------------------------------------------
-- 1. HELPER FUNCTIONS
-- ----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  NEW.updated_at = timezone('utc', now());
  RETURN NEW;
END;
$$;

-- ----------------------------------------------------------------------------
-- 2. TABLES
-- ----------------------------------------------------------------------------

-- 2.1 Profiles
CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text NOT NULL DEFAULT '',
  email text,
  avatar_url text,
  currency text NOT NULL DEFAULT 'INR' CHECK (currency IN ('INR', 'USD', 'EUR', 'GBP', 'AED', 'SGD')),
  theme_preference text NOT NULL DEFAULT 'dark' CHECK (theme_preference IN ('dark', 'light')),
  opening_balance numeric(14, 2) NOT NULL DEFAULT 0,
  monthly_income_target numeric(14, 2) NOT NULL DEFAULT 0,
  date_format text NOT NULL DEFAULT 'DD/MM/YYYY' CHECK (date_format IN ('DD/MM/YYYY', 'MM/DD/YYYY', 'YYYY-MM-DD')),
  default_payment_method text NOT NULL DEFAULT 'UPI',
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

-- 2.2 Transactions
CREATE TABLE IF NOT EXISTS public.transactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title text NOT NULL CHECK (char_length(trim(title)) > 0),
  amount numeric(14, 2) NOT NULL CHECK (amount > 0),
  type text NOT NULL CHECK (type IN ('income', 'expense')),
  category text NOT NULL CHECK (char_length(trim(category)) > 0),
  date date NOT NULL DEFAULT CURRENT_DATE,
  payment_method text NOT NULL DEFAULT 'UPI',
  notes text DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

-- 2.3 Budgets
CREATE TABLE IF NOT EXISTS public.budgets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  category text NOT NULL CHECK (char_length(trim(category)) > 0),
  amount numeric(14, 2) NOT NULL CHECK (amount > 0),
  month integer NOT NULL CHECK (month BETWEEN 1 AND 12),
  year integer NOT NULL CHECK (year BETWEEN 2000 AND 2100),
  notes text DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  CONSTRAINT budgets_unique_user_category_period UNIQUE (user_id, category, month, year)
);

-- 2.4 Savings Goals
CREATE TABLE IF NOT EXISTS public.savings_goals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title text NOT NULL CHECK (char_length(trim(title)) > 0),
  target_amount numeric(14, 2) NOT NULL CHECK (target_amount > 0),
  current_amount numeric(14, 2) NOT NULL DEFAULT 0 CHECK (current_amount >= 0),
  target_date date,
  category text NOT NULL DEFAULT 'Wealth Reserve',
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'completed')),
  notes text DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

-- 2.5 Savings Contributions
CREATE TABLE IF NOT EXISTS public.savings_contributions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  goal_id uuid NOT NULL REFERENCES public.savings_goals(id) ON DELETE CASCADE,
  amount numeric(14, 2) NOT NULL CHECK (amount > 0),
  date date NOT NULL DEFAULT CURRENT_DATE,
  notes text DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

-- 2.6 Recurring Payments
CREATE TABLE IF NOT EXISTS public.recurring_payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title text NOT NULL CHECK (char_length(trim(title)) > 0),
  amount numeric(14, 2) NOT NULL CHECK (amount > 0),
  type text NOT NULL DEFAULT 'expense' CHECK (type IN ('income', 'expense')),
  category text NOT NULL CHECK (char_length(trim(category)) > 0),
  frequency text NOT NULL CHECK (frequency IN ('weekly', 'monthly', 'yearly')),
  next_payment_date date NOT NULL,
  payment_method text NOT NULL DEFAULT 'UPI',
  is_active boolean NOT NULL DEFAULT true,
  notes text DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

-- ----------------------------------------------------------------------------
-- 3. INDEXES
-- ----------------------------------------------------------------------------

CREATE INDEX IF NOT EXISTS idx_transactions_user_date
  ON public.transactions (user_id, date DESC);

CREATE INDEX IF NOT EXISTS idx_transactions_user_type_category
  ON public.transactions (user_id, type, category);

CREATE INDEX IF NOT EXISTS idx_budgets_user_period
  ON public.budgets (user_id, year DESC, month DESC);

CREATE INDEX IF NOT EXISTS idx_savings_goals_user_status
  ON public.savings_goals (user_id, status);

CREATE INDEX IF NOT EXISTS idx_savings_contributions_goal
  ON public.savings_contributions (goal_id, date DESC);

CREATE INDEX IF NOT EXISTS idx_savings_contributions_user
  ON public.savings_contributions (user_id);

CREATE INDEX IF NOT EXISTS idx_recurring_payments_user_next_date
  ON public.recurring_payments (user_id, is_active, next_payment_date ASC);

-- ----------------------------------------------------------------------------
-- 4. TRIGGERS
-- ----------------------------------------------------------------------------

DROP TRIGGER IF EXISTS trg_profiles_updated_at ON public.profiles;
CREATE TRIGGER trg_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_transactions_updated_at ON public.transactions;
CREATE TRIGGER trg_transactions_updated_at
  BEFORE UPDATE ON public.transactions
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_budgets_updated_at ON public.budgets;
CREATE TRIGGER trg_budgets_updated_at
  BEFORE UPDATE ON public.budgets
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_savings_goals_updated_at ON public.savings_goals;
CREATE TRIGGER trg_savings_goals_updated_at
  BEFORE UPDATE ON public.savings_goals
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_recurring_payments_updated_at ON public.recurring_payments;
CREATE TRIGGER trg_recurring_payments_updated_at
  BEFORE UPDATE ON public.recurring_payments
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Automatically provision a profile whenever a new user signs up
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_currency text;
  v_theme text;
BEGIN
  v_currency := CASE
    WHEN (NEW.raw_user_meta_data ->> 'currency') IN ('INR', 'USD', 'EUR', 'GBP', 'AED', 'SGD')
      THEN NEW.raw_user_meta_data ->> 'currency'
    ELSE 'INR'
  END;

  v_theme := CASE
    WHEN (NEW.raw_user_meta_data ->> 'theme_preference') IN ('dark', 'light')
      THEN NEW.raw_user_meta_data ->> 'theme_preference'
    ELSE 'dark'
  END;

  INSERT INTO public.profiles (id, full_name, email, currency, theme_preference)
  VALUES (
    NEW.id,
    COALESCE(NULLIF(NEW.raw_user_meta_data ->> 'full_name', ''), split_part(NEW.email, '@', 1)),
    NEW.email,
    v_currency,
    v_theme
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Keep savings_goals.current_amount and status synchronized with contributions
CREATE OR REPLACE FUNCTION public.sync_savings_goal_on_contribution()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF (TG_OP = 'INSERT') THEN
    UPDATE public.savings_goals
    SET
      current_amount = GREATEST(0, current_amount + NEW.amount),
      status = CASE
        WHEN GREATEST(0, current_amount + NEW.amount) >= target_amount THEN 'completed'
        ELSE 'active'
      END,
      updated_at = timezone('utc', now())
    WHERE id = NEW.goal_id AND user_id = NEW.user_id;
    RETURN NEW;
  ELSIF (TG_OP = 'DELETE') THEN
    UPDATE public.savings_goals
    SET
      current_amount = GREATEST(0, current_amount - OLD.amount),
      status = CASE
        WHEN GREATEST(0, current_amount - OLD.amount) >= target_amount THEN 'completed'
        ELSE 'active'
      END,
      updated_at = timezone('utc', now())
    WHERE id = OLD.goal_id AND user_id = OLD.user_id;
    RETURN OLD;
  END IF;
  RETURN NULL;
END;
$$;

REVOKE ALL ON FUNCTION public.sync_savings_goal_on_contribution() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS trg_sync_savings_goal_insert ON public.savings_contributions;
CREATE TRIGGER trg_sync_savings_goal_insert
  AFTER INSERT ON public.savings_contributions
  FOR EACH ROW EXECUTE FUNCTION public.sync_savings_goal_on_contribution();

DROP TRIGGER IF EXISTS trg_sync_savings_goal_delete ON public.savings_contributions;
CREATE TRIGGER trg_sync_savings_goal_delete
  AFTER DELETE ON public.savings_contributions
  FOR EACH ROW EXECUTE FUNCTION public.sync_savings_goal_on_contribution();

-- ----------------------------------------------------------------------------
-- 5. ROW LEVEL SECURITY (RLS)
-- ----------------------------------------------------------------------------

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.budgets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.savings_goals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.savings_contributions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.recurring_payments ENABLE ROW LEVEL SECURITY;

-- Profiles Policies
DROP POLICY IF EXISTS "Users can view own profile" ON public.profiles;
CREATE POLICY "Users can view own profile"
  ON public.profiles FOR SELECT
  TO authenticated
  USING ((select auth.uid()) = id);

DROP POLICY IF EXISTS "Users can insert own profile" ON public.profiles;
CREATE POLICY "Users can insert own profile"
  ON public.profiles FOR INSERT
  TO authenticated
  WITH CHECK ((select auth.uid()) = id);

DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;
CREATE POLICY "Users can update own profile"
  ON public.profiles FOR UPDATE
  TO authenticated
  USING ((select auth.uid()) = id)
  WITH CHECK ((select auth.uid()) = id);

-- Transactions Policies
DROP POLICY IF EXISTS "Users can view own transactions" ON public.transactions;
CREATE POLICY "Users can view own transactions"
  ON public.transactions FOR SELECT
  TO authenticated
  USING ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "Users can insert own transactions" ON public.transactions;
CREATE POLICY "Users can insert own transactions"
  ON public.transactions FOR INSERT
  TO authenticated
  WITH CHECK ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "Users can update own transactions" ON public.transactions;
CREATE POLICY "Users can update own transactions"
  ON public.transactions FOR UPDATE
  TO authenticated
  USING ((select auth.uid()) = user_id)
  WITH CHECK ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "Users can delete own transactions" ON public.transactions;
CREATE POLICY "Users can delete own transactions"
  ON public.transactions FOR DELETE
  TO authenticated
  USING ((select auth.uid()) = user_id);

-- Budgets Policies
DROP POLICY IF EXISTS "Users can view own budgets" ON public.budgets;
CREATE POLICY "Users can view own budgets"
  ON public.budgets FOR SELECT
  TO authenticated
  USING ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "Users can insert own budgets" ON public.budgets;
CREATE POLICY "Users can insert own budgets"
  ON public.budgets FOR INSERT
  TO authenticated
  WITH CHECK ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "Users can update own budgets" ON public.budgets;
CREATE POLICY "Users can update own budgets"
  ON public.budgets FOR UPDATE
  TO authenticated
  USING ((select auth.uid()) = user_id)
  WITH CHECK ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "Users can delete own budgets" ON public.budgets;
CREATE POLICY "Users can delete own budgets"
  ON public.budgets FOR DELETE
  TO authenticated
  USING ((select auth.uid()) = user_id);

-- Savings Goals Policies
DROP POLICY IF EXISTS "Users can view own savings goals" ON public.savings_goals;
CREATE POLICY "Users can view own savings goals"
  ON public.savings_goals FOR SELECT
  TO authenticated
  USING ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "Users can insert own savings goals" ON public.savings_goals;
CREATE POLICY "Users can insert own savings goals"
  ON public.savings_goals FOR INSERT
  TO authenticated
  WITH CHECK ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "Users can update own savings goals" ON public.savings_goals;
CREATE POLICY "Users can update own savings goals"
  ON public.savings_goals FOR UPDATE
  TO authenticated
  USING ((select auth.uid()) = user_id)
  WITH CHECK ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "Users can delete own savings goals" ON public.savings_goals;
CREATE POLICY "Users can delete own savings goals"
  ON public.savings_goals FOR DELETE
  TO authenticated
  USING ((select auth.uid()) = user_id);

-- Savings Contributions Policies (also verifies goal belongs to user)
DROP POLICY IF EXISTS "Users can view own savings contributions" ON public.savings_contributions;
CREATE POLICY "Users can view own savings contributions"
  ON public.savings_contributions FOR SELECT
  TO authenticated
  USING ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "Users can insert own savings contributions" ON public.savings_contributions;
CREATE POLICY "Users can insert own savings contributions"
  ON public.savings_contributions FOR INSERT
  TO authenticated
  WITH CHECK (
    (select auth.uid()) = user_id
    AND EXISTS (
      SELECT 1 FROM public.savings_goals g
      WHERE g.id = goal_id AND g.user_id = (select auth.uid())
    )
  );

DROP POLICY IF EXISTS "Users can delete own savings contributions" ON public.savings_contributions;
CREATE POLICY "Users can delete own savings contributions"
  ON public.savings_contributions FOR DELETE
  TO authenticated
  USING ((select auth.uid()) = user_id);

-- Recurring Payments Policies
DROP POLICY IF EXISTS "Users can view own recurring payments" ON public.recurring_payments;
CREATE POLICY "Users can view own recurring payments"
  ON public.recurring_payments FOR SELECT
  TO authenticated
  USING ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "Users can insert own recurring payments" ON public.recurring_payments;
CREATE POLICY "Users can insert own recurring payments"
  ON public.recurring_payments FOR INSERT
  TO authenticated
  WITH CHECK ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "Users can update own recurring payments" ON public.recurring_payments;
CREATE POLICY "Users can update own recurring payments"
  ON public.recurring_payments FOR UPDATE
  TO authenticated
  USING ((select auth.uid()) = user_id)
  WITH CHECK ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "Users can delete own recurring payments" ON public.recurring_payments;
CREATE POLICY "Users can delete own recurring payments"
  ON public.recurring_payments FOR DELETE
  TO authenticated
  USING ((select auth.uid()) = user_id);

-- ----------------------------------------------------------------------------
-- 6. BACKFILL EXISTING USERS, GRANTS & POSTGREST SCHEMA RELOAD
-- ----------------------------------------------------------------------------

INSERT INTO public.profiles (id, full_name, email, currency, theme_preference)
SELECT
  u.id,
  COALESCE(NULLIF(u.raw_user_meta_data ->> 'full_name', ''), split_part(u.email, '@', 1)),
  u.email,
  CASE
    WHEN (u.raw_user_meta_data ->> 'currency') IN ('INR', 'USD', 'EUR', 'GBP', 'AED', 'SGD')
      THEN u.raw_user_meta_data ->> 'currency'
    ELSE 'INR'
  END,
  CASE
    WHEN (u.raw_user_meta_data ->> 'theme_preference') IN ('dark', 'light')
      THEN u.raw_user_meta_data ->> 'theme_preference'
    ELSE 'dark'
  END
FROM auth.users u
ON CONFLICT (id) DO NOTHING;

GRANT USAGE ON SCHEMA public TO anon, authenticated;

GRANT SELECT, INSERT, UPDATE, DELETE
  ON public.profiles,
     public.transactions,
     public.budgets,
     public.savings_goals,
     public.savings_contributions,
     public.recurring_payments
  TO authenticated;

-- ----------------------------------------------------------------------------
-- 7. ATOMIC USER DATA RESET RPC (SECURITY INVOKER — PRESERVES RLS)
-- ----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.reset_user_financial_data(p_scope text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
DECLARE
  v_uid uuid;
  v_tx_deleted integer := 0;
  v_budgets_deleted integer := 0;
  v_goals_deleted integer := 0;
  v_contribs_deleted integer := 0;
  v_recurring_deleted integer := 0;
BEGIN
  v_uid := auth.uid();
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required to reset financial data.'
      USING ERRCODE = '42501';
  END IF;

  IF p_scope NOT IN ('transactions', 'financial_data', 'start_fresh') THEN
    RAISE EXCEPTION 'Invalid reset scope: %. Expected transactions, financial_data, or start_fresh.', p_scope
      USING ERRCODE = '22023';
  END IF;

  IF p_scope = 'transactions' THEN
    DELETE FROM public.transactions
    WHERE user_id = v_uid;
    GET DIAGNOSTICS v_tx_deleted = ROW_COUNT;
  ELSE
    DELETE FROM public.savings_contributions
    WHERE user_id = v_uid;
    GET DIAGNOSTICS v_contribs_deleted = ROW_COUNT;

    DELETE FROM public.savings_goals
    WHERE user_id = v_uid;
    GET DIAGNOSTICS v_goals_deleted = ROW_COUNT;

    DELETE FROM public.budgets
    WHERE user_id = v_uid;
    GET DIAGNOSTICS v_budgets_deleted = ROW_COUNT;

    DELETE FROM public.recurring_payments
    WHERE user_id = v_uid;
    GET DIAGNOSTICS v_recurring_deleted = ROW_COUNT;

    DELETE FROM public.transactions
    WHERE user_id = v_uid;
    GET DIAGNOSTICS v_tx_deleted = ROW_COUNT;

    UPDATE public.profiles
    SET
      opening_balance = 0,
      monthly_income_target = 0,
      updated_at = timezone('utc', now())
    WHERE id = v_uid;
  END IF;

  RETURN jsonb_build_object(
    'scope', p_scope,
    'user_id', v_uid,
    'deleted_transactions', v_tx_deleted,
    'deleted_budgets', v_budgets_deleted,
    'deleted_savings_goals', v_goals_deleted,
    'deleted_savings_contributions', v_contribs_deleted,
    'deleted_recurring_payments', v_recurring_deleted
  );
END;
$$;

REVOKE ALL ON FUNCTION public.reset_user_financial_data(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.reset_user_financial_data(text) TO authenticated;

NOTIFY pgrst, 'reload schema';
