import React, { useState } from 'react';
import { Check, Copy, Database, ShieldCheck } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import schemaSql from '../../../supabase/schema.sql?raw';

interface SupabaseSetupModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const ENV_SNIPPET = `VITE_SUPABASE_URL=https://your-project-id.supabase.co
VITE_SUPABASE_ANON_KEY=your-public-anon-key`;

export const SupabaseSetupModal: React.FC<SupabaseSetupModalProps> = ({ isOpen, onClose }) => {
  const [copiedEnv, setCopiedEnv] = useState(false);
  const [copiedSql, setCopiedSql] = useState(false);

  const handleCopyEnv = async () => {
    try {
      await navigator.clipboard.writeText(ENV_SNIPPET);
      setCopiedEnv(true);
      setTimeout(() => setCopiedEnv(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleCopySql = async () => {
    try {
      await navigator.clipboard.writeText(schemaSql);
      setCopiedSql(true);
      setTimeout(() => setCopiedSql(false), 2500);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Connect Supabase Backend"
      subtitle="Enable live PostgreSQL persistence, Supabase Auth, and Row Level Security."
      maxWidthClass="max-w-xl"
    >
      <div className="space-y-4 text-sm">
        <div className="p-3.5 rounded-xl bg-bg-elevated border border-border space-y-2.5">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
            <div className="flex items-start gap-3 min-w-0">
              <Database className="w-5 h-5 text-accent-green shrink-0 mt-0.5" />
              <div className="space-y-1 min-w-0">
                <p className="font-semibold text-text-primary">1. Apply the PostgreSQL Schema</p>
                <p className="text-xs text-text-secondary leading-relaxed">
                  Open your Supabase project <strong>SQL Editor</strong> and execute{' '}
                  <code className="px-1.5 py-0.5 rounded bg-bg-card border border-border font-mono text-[11px] text-accent-green break-all">
                    supabase/migrations/001_initial_schema.sql
                  </code>{' '}
                  (or <code className="font-mono text-[11px]">supabase/schema.sql</code>). This provisions{' '}
                  <code className="font-mono text-[11px]">profiles</code>,{' '}
                  <code className="font-mono text-[11px]">transactions</code>,{' '}
                  <code className="font-mono text-[11px]">budgets</code>,{' '}
                  <code className="font-mono text-[11px]">savings_goals</code>,{' '}
                  <code className="font-mono text-[11px]">savings_contributions</code>, and{' '}
                  <code className="font-mono text-[11px]">recurring_payments</code> with indexes, triggers, and RLS.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleCopySql}
              className="self-start inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold border border-border bg-bg-card hover:bg-bg-hover text-text-primary transition-colors shrink-0"
            >
              {copiedSql ? <Check className="w-3.5 h-3.5 text-accent-green" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedSql ? 'Copied SQL' : 'Copy SQL'}</span>
            </button>
          </div>
        </div>

        <div className="p-3.5 rounded-xl bg-bg-elevated border border-border space-y-2.5">
          <div className="flex items-center justify-between">
            <p className="font-semibold text-text-primary">2. Configure .env Credentials</p>
            <button
              type="button"
              onClick={handleCopyEnv}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold border border-border bg-bg-card hover:bg-bg-hover text-text-secondary hover:text-text-primary transition-colors"
            >
              {copiedEnv ? <Check className="w-3.5 h-3.5 text-accent-green" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedEnv ? 'Copied' : 'Copy'}</span>
            </button>
          </div>
          <pre className="p-3 rounded-lg bg-bg-main border border-border font-mono text-xs text-text-primary overflow-x-auto">
            {ENV_SNIPPET}
          </pre>
          <p className="text-xs text-text-secondary">
            Save these keys in a <code className="font-mono text-[11px]">.env</code> file at the project root and restart the Vite server.
          </p>
        </div>

        <div className="p-3.5 rounded-xl bg-accent-green-soft border border-accent-green/25 flex items-start gap-3">
          <ShieldCheck className="w-5 h-5 text-accent-green shrink-0 mt-0.5" />
          <p className="text-xs text-text-primary leading-relaxed">
            <strong>Security Guarantee:</strong> Only the public anon/publishable key is used in the browser. Row Level Security ensures every user can read and mutate only their own financial records.
          </p>
        </div>
      </div>
    </Modal>
  );
};
