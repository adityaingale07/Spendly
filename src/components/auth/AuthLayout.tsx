import React, { useState } from 'react';
import { Database, Lock, PieChart, ShieldCheck, Wallet } from 'lucide-react';
import { SpendlyLogo } from '@/components/brand/SpendlyLogo';
import { SupabaseSetupModal } from '@/components/modals/SupabaseSetupModal';
import { ThemeToggle } from '@/components/ui/ThemeToggle';
import { useAuth } from '@/context/AuthContext';

interface AuthLayoutProps {
  title: string;
  subtitle: string;
  children: React.ReactNode;
}

const HIGHLIGHTS = [
  {
    icon: Wallet,
    title: 'Unified Balance & Cashflow',
    desc: 'Track net worth, budgets, and monthly savings rate with Indian number formatting.',
  },
  {
    icon: PieChart,
    title: 'Real-Time Spending Intelligence',
    desc: 'Interactive daily, weekly, monthly, and yearly analytics powered by live ledger data.',
  },
  {
    icon: ShieldCheck,
    title: 'Row Level Security Isolation',
    desc: 'PostgreSQL RLS ensures your personal financial history remains strictly yours.',
  },
];

export const AuthLayout: React.FC<AuthLayoutProps> = ({ title, subtitle, children }) => {
  const { isSupabaseReady, enterDemoMode } = useAuth();
  const [showSetup, setShowSetup] = useState(false);

  return (
    <div className="min-h-screen bg-bg-main text-text-primary grid grid-cols-1 lg:grid-cols-12 theme-transition">
      {/* Left Brand Column */}
      <div className="hidden lg:flex lg:col-span-5 bg-bg-sidebar border-r border-border flex-col justify-between p-10">
        <div>
          <SpendlyLogo size="lg" showTagline />

          <div className="mt-12 space-y-3">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-accent-green-soft text-accent-green text-xs font-semibold">
              <Lock className="w-3.5 h-3.5" />
              <span>Midnight Banking Edition</span>
            </span>
            <h2 className="text-3xl font-bold tracking-tight text-text-primary leading-tight">
              Private wealth clarity for everyday finance.
            </h2>
            <p className="text-sm text-text-secondary leading-relaxed max-w-md">
              Built for disciplined cashflow tracking, category budgeting, recurring obligations, and goal-oriented savings.
            </p>
          </div>

          <div className="mt-10 space-y-5">
            {HIGHLIGHTS.map(({ icon: Icon, title: itemTitle, desc }) => (
              <div key={itemTitle} className="flex items-start gap-3.5">
                <div className="w-9 h-9 rounded-xl bg-bg-elevated border border-border flex items-center justify-center text-accent-green shrink-0 mt-0.5">
                  <Icon className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-text-primary">{itemTitle}</p>
                  <p className="text-xs text-text-secondary mt-0.5 leading-relaxed">{desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="pt-6 border-t border-border flex items-center justify-between text-xs text-text-secondary">
          <span>Spendly Personal Finance</span>
          <span>Encrypted via Supabase Auth</span>
        </div>
      </div>

      {/* Right Form Column */}
      <div className="lg:col-span-7 flex flex-col min-h-screen min-h-[100dvh] min-w-0">
        <div className="flex items-center justify-between gap-2 px-4 sm:px-6 py-4 sm:py-5">
          <div className="lg:hidden min-w-0">
            <SpendlyLogo size="sm" showTagline />
          </div>
          <div className="ml-auto flex items-center gap-2 sm:gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setShowSetup(true)}
              className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl text-xs font-semibold border border-border bg-bg-card hover:bg-bg-hover text-text-secondary hover:text-text-primary transition-colors"
            >
              <Database className="w-3.5 h-3.5 text-accent-blue shrink-0" />
              <span className="hidden min-[400px]:inline">Setup Guide</span>
              <span className="min-[400px]:hidden">Setup</span>
            </button>
            <ThemeToggle variant="icon" />
          </div>
        </div>

        <div className="flex-1 flex items-center justify-center px-4 sm:px-5 py-5 sm:py-6 pb-[calc(1.5rem+env(safe-area-inset-bottom))]">
          <div className="w-full max-w-md space-y-5">
            <div>
              <h1 className="text-2xl font-bold text-text-primary tracking-tight">{title}</h1>
              <p className="text-sm text-text-secondary mt-1">{subtitle}</p>
            </div>

            {!isSupabaseReady && (
              <div className="p-4 rounded-2xl bg-bg-card border border-border space-y-3">
                <div className="flex items-start gap-3">
                  <Database className="w-5 h-5 text-accent-blue shrink-0 mt-0.5" />
                  <div className="text-xs text-text-secondary leading-relaxed">
                    <p className="font-semibold text-text-primary mb-0.5">
                      Supabase credentials not detected in .env
                    </p>
                    <p>
                      You can explore the complete interactive application right now using the local Preview Sandbox, or view the Supabase setup guide.
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={enterDemoMode}
                    className="px-3.5 py-2 rounded-xl bg-accent-green text-accent-green-fg text-xs font-semibold hover:opacity-90 transition-opacity"
                  >
                    Launch Preview Sandbox
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowSetup(true)}
                    className="px-3.5 py-2 rounded-xl border border-border bg-bg-elevated text-text-primary text-xs font-semibold hover:bg-bg-hover transition-colors"
                  >
                    View Setup Instructions
                  </button>
                </div>
              </div>
            )}

            <div className="bank-card p-5 sm:p-7">{children}</div>
          </div>
        </div>
      </div>

      <SupabaseSetupModal isOpen={showSetup} onClose={() => setShowSetup(false)} />
    </div>
  );
};
