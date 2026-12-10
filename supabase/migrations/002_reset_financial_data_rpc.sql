-- ============================================================================
-- SPENDLY 2.0 — DATA RESET & WORKSPACE MANAGEMENT RPC
-- Atomic, RLS-preserving (SECURITY INVOKER) reset operations scoped to auth.uid()
-- ============================================================================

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
    -- Respect foreign key dependencies: delete contributions before savings_goals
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

    -- Reset opening balance and income target while preserving profile, currency & theme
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
