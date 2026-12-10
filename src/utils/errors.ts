export interface SupabaseErrorLike {
  message?: unknown;
  details?: unknown;
  hint?: unknown;
  code?: unknown;
  status?: unknown;
}

export function getErrorMessage(
  err: unknown,
  fallback = 'An unexpected error occurred.'
): string {
  if (err instanceof Error && err.message) {
    return err.message;
  }

  if (typeof err === 'object' && err !== null) {
    const obj = err as SupabaseErrorLike;
    const rawMsg = typeof obj.message === 'string' ? obj.message.trim() : '';
    const code = typeof obj.code === 'string' ? obj.code.trim() : '';
    const details = typeof obj.details === 'string' ? obj.details.trim() : '';
    const hint = typeof obj.hint === 'string' ? obj.hint.trim() : '';

    if (
      code === 'PGRST205' ||
      rawMsg.includes('schema cache') ||
      (rawMsg.includes('relation') && rawMsg.includes('does not exist'))
    ) {
      return `${rawMsg || 'Database table not found.'} Apply supabase/migrations/001_initial_schema.sql in your Supabase SQL Editor and reload.`;
    }

    if (code === '42501' || rawMsg.toLowerCase().includes('row-level security')) {
      return `Permission denied by Row Level Security (${code || 'RLS'}). Confirm you are signed in and RLS policies from supabase/migrations/001_initial_schema.sql are applied.`;
    }

    if (code === '23503') {
      return `Database reference error (${code}): ${details || rawMsg}`;
    }

    if (code === '23514') {
      return `Validation constraint failed (${code}): ${details || rawMsg}`;
    }

    if (rawMsg) {
      const extra = [details, hint].filter(Boolean).join(' — ');
      return extra ? `${rawMsg} (${extra})` : rawMsg;
    }
  }

  if (typeof err === 'string' && err.trim()) {
    return err.trim();
  }

  return fallback;
}

export function toAppError(err: unknown, operation: string): Error {
  console.error(`[Spendly Supabase Error] ${operation}:`, err);

  const readable = getErrorMessage(err, `Operation failed: ${operation}`);
  const wrapped = new Error(readable) as Error & {
    code?: unknown;
    details?: unknown;
    hint?: unknown;
    cause?: unknown;
  };

  if (typeof err === 'object' && err !== null) {
    const obj = err as SupabaseErrorLike;
    wrapped.code = obj.code;
    wrapped.details = obj.details;
    wrapped.hint = obj.hint;
  }
  wrapped.cause = err;
  return wrapped;
}
