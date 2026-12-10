import { describe, expect, it } from 'vitest';
import { getErrorMessage, toAppError } from '@/utils/errors';

describe('Supabase error formatting', () => {
  it('extracts message from Supabase PostgrestError plain objects', () => {
    const postgrestErr = {
      code: 'PGRST205',
      details: null,
      hint: null,
      message: "Could not find the table 'public.transactions' in the schema cache",
    };

    const msg = getErrorMessage(postgrestErr);
    expect(msg).toContain("Could not find the table 'public.transactions' in the schema cache");
    expect(msg).toContain('001_initial_schema.sql');
  });

  it('extracts RLS 42501 error clearly', () => {
    const rlsErr = {
      code: '42501',
      message: 'new row violates row-level security policy for table "transactions"',
    };

    const msg = getErrorMessage(rlsErr);
    expect(msg).toContain('Row Level Security');
    expect(msg).toContain('42501');
  });

  it('wraps plain objects into real Error instances via toAppError', () => {
    const err = toAppError(
      { code: '23514', message: 'violates check constraint', details: 'amount > 0' },
      'transactions.insert'
    );
    expect(err).toBeInstanceOf(Error);
    expect(err.message).toContain('amount > 0');
  });
});
