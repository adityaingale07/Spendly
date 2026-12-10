import React, { useEffect } from 'react';
import { NavLink } from 'react-router-dom';
import {
  ArrowDownLeft,
  ArrowUpRight,
  BarChart3,
  ChevronLeft,
  ChevronRight,
  FileSpreadsheet,
  LayoutDashboard,
  ListOrdered,
  LogOut,
  PiggyBank,
  Repeat,
  Settings,
  Wallet,
  X,
} from 'lucide-react';
import { SpendlyLogo } from '@/components/brand/SpendlyLogo';
import { useAuth } from '@/context/AuthContext';
import { useFinance } from '@/context/FinanceContext';

export const NAV_ITEMS = [
  { to: '/', label: 'Overview', icon: LayoutDashboard },
  { to: '/transactions', label: 'Transactions', icon: ListOrdered },
  { to: '/income', label: 'Income', icon: ArrowDownLeft },
  { to: '/expenses', label: 'Expenses', icon: ArrowUpRight },
  { to: '/budgets', label: 'Budgets', icon: Wallet },
  { to: '/analytics', label: 'Analytics', icon: BarChart3 },
  { to: '/savings', label: 'Savings Goals', icon: PiggyBank },
  { to: '/recurring', label: 'Recurring Payments', icon: Repeat },
  { to: '/reports', label: 'Reports', icon: FileSpreadsheet },
  { to: '/settings', label: 'Settings', icon: Settings },
] as const;

interface SidebarProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
}) => {
  const { user, signOut, isDemoMode } = useAuth();
  const { profile } = useFinance();

  useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCloseMobile();
    };
    window.addEventListener('keydown', onKeyDown);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = prevOverflow;
    };
  }, [mobileOpen, onCloseMobile]);

  const displayName = profile?.full_name || user?.fullName || 'Account Holder';
  const displayEmail = profile?.email || user?.email || '';
  const initials = displayName
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('') || 'SP';

  const renderNavContent = (isMobileDrawer = false) => {
    const isCollapsed = !isMobileDrawer && collapsed;

    return (
      <div className="flex flex-col h-full bg-bg-sidebar border-r border-border theme-transition">
        {/* Top Brand + Collapse Control */}
        <div
          className={`flex items-center ${
            isCollapsed ? 'justify-center px-3' : 'justify-between px-4'
          } h-16 border-b border-border shrink-0`}
        >
          <SpendlyLogo collapsed={isCollapsed} showTagline={!isCollapsed} />

          {isMobileDrawer ? (
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Close navigation menu"
              className="p-1.5 rounded-lg text-text-secondary hover:text-text-primary hover:bg-bg-hover"
            >
              <X className="w-5 h-5" />
            </button>
          ) : (
            !isCollapsed && (
              <button
                type="button"
                onClick={onToggleCollapse}
                aria-label="Collapse sidebar"
                title="Collapse sidebar"
                className="p-1.5 rounded-lg text-text-secondary hover:text-text-primary hover:bg-bg-hover transition-colors"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
            )
          )}
        </div>

        {isCollapsed && (
          <div className="flex justify-center pt-3">
            <button
              type="button"
              onClick={onToggleCollapse}
              aria-label="Expand sidebar"
              title="Expand sidebar"
              className="p-1.5 rounded-lg border border-border bg-bg-elevated text-text-secondary hover:text-text-primary hover:bg-bg-hover transition-colors"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Navigation Links */}
        <nav
          aria-label="Primary Navigation"
          className="flex-1 overflow-y-auto px-2.5 py-4 space-y-1"
        >
          {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              onClick={isMobileDrawer ? onCloseMobile : undefined}
              title={isCollapsed ? label : undefined}
              className={({ isActive }) =>
                `group relative flex items-center ${
                  isCollapsed ? 'justify-center px-2' : 'gap-3 px-3'
                } py-2.5 rounded-xl text-sm font-medium transition-all ${
                  isActive
                    ? 'bg-accent-green-soft text-accent-green font-semibold'
                    : 'text-text-secondary hover:text-text-primary hover:bg-bg-hover'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="absolute left-0 top-2 bottom-2 w-[3px] rounded-r-full bg-accent-green"
                    />
                  )}
                  <Icon
                    className={`w-[18px] h-[18px] shrink-0 transition-colors ${
                      isActive
                        ? 'text-accent-green'
                        : 'text-text-secondary group-hover:text-text-primary'
                    }`}
                  />
                  {!isCollapsed && <span className="truncate">{label}</span>}
                </>
              )}
            </NavLink>
          ))}
        </nav>

        {/* Bottom User Profile Section */}
        <div
          className={`p-3 border-t border-border shrink-0 ${
            isMobileDrawer ? 'pb-[calc(0.75rem+env(safe-area-inset-bottom))]' : ''
          }`}
        >
          <div
            className={`flex items-center ${
              isCollapsed ? 'justify-center' : 'justify-between gap-2.5'
            } p-2 rounded-xl bg-bg-elevated border border-border`}
          >
            <NavLink
              to="/settings"
              onClick={isMobileDrawer ? onCloseMobile : undefined}
              className="flex items-center gap-2.5 min-w-0 flex-1"
              title={displayName}
            >
              <div className="w-8 h-8 rounded-lg bg-accent-green-soft text-accent-green font-bold text-xs flex items-center justify-center shrink-0 border border-accent-green/25">
                {initials}
              </div>
              {!isCollapsed && (
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-text-primary truncate">{displayName}</p>
                  <p className="text-[11px] text-text-secondary truncate">
                    {isDemoMode ? 'Preview Sandbox' : displayEmail}
                  </p>
                </div>
              )}
            </NavLink>

            {!isCollapsed && (
              <button
                type="button"
                onClick={() => void signOut()}
                aria-label="Sign out"
                title="Sign out"
                className="p-1.5 rounded-lg text-text-secondary hover:text-accent-danger hover:bg-accent-danger-soft transition-colors shrink-0"
              >
                <LogOut className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </div>
    );
  };

  return (
    <>
      {/* Desktop Sticky Sidebar */}
      <aside
        className={`hidden lg:block shrink-0 h-screen sticky top-0 transition-[width] duration-200 ease-out ${
          collapsed ? 'w-[76px]' : 'w-[256px]'
        }`}
      >
        {renderNavContent(false)}
      </aside>

      {/* Mobile / Tablet Slide-over Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-[2px]"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-[272px] max-w-[85vw] h-[100dvh] shadow-elevated">
            {renderNavContent(true)}
          </aside>
        </div>
      )}
    </>
  );
};
