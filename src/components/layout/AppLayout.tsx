import React, { useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertTriangle,
  BarChart3,
  LayoutDashboard,
  ListOrdered,
  Plus,
  RefreshCw,
  Wallet,
} from 'lucide-react';
import { BudgetModal } from '@/components/modals/BudgetModal';
import { SavingsGoalModal } from '@/components/modals/SavingsGoalModal';
import { SupabaseSetupModal } from '@/components/modals/SupabaseSetupModal';
import { TransactionModal } from '@/components/modals/TransactionModal';
import { useAuth } from '@/context/AuthContext';
import { useFinance } from '@/context/FinanceContext';
import { Sidebar } from './Sidebar';
import { TopNav } from './TopNav';

const ROUTE_TITLES: Record<string, string> = {
  '/': 'Financial Overview',
  '/transactions': 'Transactions',
  '/income': 'Income Management',
  '/expenses': 'Expense Management',
  '/budgets': 'Budget Management',
  '/analytics': 'Financial Analytics',
  '/savings': 'Savings Goals',
  '/recurring': 'Recurring Payments',
  '/reports': 'Financial Reports',
  '/settings': 'Settings',
};

export const AppLayout: React.FC = () => {
  const location = useLocation();
  const { isDemoMode } = useAuth();
  const { quickModal, setQuickModal, error, refreshData } = useFinance();

  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [showSupabaseSetup, setShowSupabaseSetup] = useState(false);

  const pageTitle = ROUTE_TITLES[location.pathname] ?? 'Spendly';

  return (
    <div className="min-h-screen min-h-[100dvh] flex bg-bg-main text-text-primary theme-transition overflow-x-clip">
      <Sidebar
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex-1 flex flex-col min-w-0">
        <TopNav
          pageTitle={pageTitle}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          onOpenSupabaseSetup={() => setShowSupabaseSetup(true)}
        />

        <main className="flex-1 p-4 sm:p-6 pb-[calc(5.25rem+env(safe-area-inset-bottom))] lg:pb-8 max-w-[1440px] w-full min-w-0 mx-auto">
          {!isDemoMode && error && (
            <div
              role="alert"
              className="mb-5 p-4 rounded-2xl bg-accent-danger-soft border border-accent-danger/35 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="flex items-start gap-3">
                <AlertTriangle className="w-5 h-5 text-accent-danger shrink-0 mt-0.5" />
                <div className="text-xs space-y-0.5">
                  <p className="font-bold text-text-primary">Supabase Connection / Schema Issue</p>
                  <p className="text-text-secondary leading-relaxed">{error}</p>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setShowSupabaseSetup(true)}
                  className="px-3 py-1.5 rounded-xl bg-bg-card border border-border hover:bg-bg-hover text-xs font-semibold text-text-primary transition-colors"
                >
                  Setup SQL
                </button>
                <button
                  type="button"
                  onClick={() => void refreshData()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-accent-green text-accent-green-fg text-xs font-semibold hover:opacity-90 transition-opacity"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Retry</span>
                </button>
              </div>
            </div>
          )}
          <AnimatePresence mode="wait">
            <motion.div
              key={location.pathname}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.18, ease: 'easeOut' }}
            >
              <Outlet />
            </motion.div>
          </AnimatePresence>
        </main>
      </div>

      {/* Dedicated Mobile Bottom Navigation */}
      <nav
        aria-label="Mobile Navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 min-h-16 bg-bg-sidebar/95 backdrop-blur-md border-t border-border px-1.5 sm:px-2 pt-1 pb-[max(0.25rem,env(safe-area-inset-bottom))] flex items-center justify-around"
      >
        <NavLink
          to="/"
          end
          className={({ isActive }) =>
            `flex flex-col items-center gap-1 px-2 sm:px-3 py-1.5 rounded-xl text-[11px] font-medium ${
              isActive ? 'text-accent-green' : 'text-text-secondary'
            }`
          }
        >
          <LayoutDashboard className="w-5 h-5" />
          <span>Overview</span>
        </NavLink>

        <NavLink
          to="/transactions"
          className={({ isActive }) =>
            `flex flex-col items-center gap-1 px-2 sm:px-3 py-1.5 rounded-xl text-[11px] font-medium ${
              isActive ? 'text-accent-green' : 'text-text-secondary'
            }`
          }
        >
          <ListOrdered className="w-5 h-5" />
          <span>Ledger</span>
        </NavLink>

        <button
          type="button"
          onClick={() => setQuickModal('expense')}
          aria-label="Quick add transaction"
          className="w-11 h-11 -mt-4 rounded-2xl bg-accent-green text-accent-green-fg shadow-elevated flex items-center justify-center hover:opacity-95 transition-opacity shrink-0"
        >
          <Plus className="w-5 h-5 stroke-[2.5]" />
        </button>

        <NavLink
          to="/budgets"
          className={({ isActive }) =>
            `flex flex-col items-center gap-1 px-2 sm:px-3 py-1.5 rounded-xl text-[11px] font-medium ${
              isActive ? 'text-accent-green' : 'text-text-secondary'
            }`
          }
        >
          <Wallet className="w-5 h-5" />
          <span>Budgets</span>
        </NavLink>

        <NavLink
          to="/analytics"
          className={({ isActive }) =>
            `flex flex-col items-center gap-1 px-2 sm:px-3 py-1.5 rounded-xl text-[11px] font-medium ${
              isActive ? 'text-accent-green' : 'text-text-secondary'
            }`
          }
        >
          <BarChart3 className="w-5 h-5" />
          <span>Analytics</span>
        </NavLink>
      </nav>

      {/* Global Quick-Action Modals */}
      <TransactionModal
        isOpen={quickModal === 'expense' || quickModal === 'income'}
        onClose={() => setQuickModal(null)}
        defaultType={quickModal === 'income' ? 'income' : 'expense'}
      />

      <BudgetModal
        isOpen={quickModal === 'budget'}
        onClose={() => setQuickModal(null)}
      />

      <SavingsGoalModal
        isOpen={quickModal === 'goal'}
        onClose={() => setQuickModal(null)}
      />

      <SupabaseSetupModal
        isOpen={showSupabaseSetup}
        onClose={() => setShowSupabaseSetup(false)}
      />
    </div>
  );
};
