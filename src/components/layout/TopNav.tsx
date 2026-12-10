import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  Bell,
  CalendarClock,
  CheckCircle2,
  Database,
  LogOut,
  Menu,
  Search,
  Settings,
  User as UserIcon,
} from 'lucide-react';
import { ThemeToggle } from '@/components/ui/ThemeToggle';
import { useAuth } from '@/context/AuthContext';
import { useFinance } from '@/context/FinanceContext';

interface TopNavProps {
  pageTitle: string;
  onOpenMobileMenu: () => void;
  onOpenSupabaseSetup: () => void;
}

export const TopNav: React.FC<TopNavProps> = ({
  pageTitle,
  onOpenMobileMenu,
  onOpenSupabaseSetup,
}) => {
  const navigate = useNavigate();
  const { user, isDemoMode, signOut } = useAuth();
  const { profile, notifications, globalSearch, setGlobalSearch, currency } = useFinance();

  const [showNotifications, setShowNotifications] = useState(false);
  const [showProfileMenu, setShowProfileMenu] = useState(false);

  const notifRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setShowNotifications(false);
      }
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) {
        setShowProfileMenu(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    navigate('/transactions');
  };

  const displayName = profile?.full_name || user?.fullName || 'Account Holder';
  const displayEmail = profile?.email || user?.email || '';
  const initials =
    displayName
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase())
      .join('') || 'SP';

  return (
    <header className="sticky top-0 z-30 h-16 bg-bg-sidebar/95 backdrop-blur-sm border-b border-border px-3.5 sm:px-6 flex items-center justify-between gap-2 sm:gap-3 theme-transition">
      {/* Left: Mobile menu button + Current Page Title */}
      <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
          className="lg:hidden h-9 w-9 rounded-xl border border-border bg-bg-card hover:bg-bg-hover flex items-center justify-center text-text-primary shrink-0"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div className="min-w-0">
          <h1 className="text-base sm:text-lg font-bold text-text-primary truncate">{pageTitle}</h1>
          {isDemoMode && (
            <button
              type="button"
              onClick={onOpenSupabaseSetup}
              className="hidden sm:inline-flex items-center gap-1 text-[11px] font-medium text-accent-blue hover:underline"
            >
              <Database className="w-3 h-3" />
              <span>Preview Sandbox · Connect Supabase</span>
            </button>
          )}
        </div>
      </div>

      {/* Right: Search + Theme Toggle + Notifications + Profile */}
      <div className="flex items-center gap-2 sm:gap-3">
        <form onSubmit={handleSearchSubmit} className="hidden md:block relative w-64 lg:w-72">
          <Search className="w-4 h-4 text-text-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={globalSearch}
            onChange={(e) => setGlobalSearch(e.target.value)}
            placeholder="Search transactions..."
            aria-label="Search transactions"
            className="bank-input w-full h-9 pl-9 pr-3 text-xs sm:text-sm"
          />
        </form>

        <ThemeToggle variant="icon" />

        {/* Notifications Popover */}
        <div className="relative" ref={notifRef}>
          <button
            type="button"
            onClick={() => {
              setShowNotifications((prev) => !prev);
              setShowProfileMenu(false);
            }}
            aria-label="Notifications"
            className="relative h-9 w-9 rounded-xl border border-border bg-bg-card hover:bg-bg-hover text-text-secondary hover:text-text-primary flex items-center justify-center transition-colors"
          >
            <Bell className="w-4 h-4" />
            {notifications.length > 0 && (
              <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-accent-green" />
            )}
          </button>

          {showNotifications && (
            <div className="fixed inset-x-3 top-[4.25rem] sm:inset-auto sm:absolute sm:right-0 sm:top-auto sm:mt-2 sm:w-96 bank-card-elevated border border-border shadow-elevated overflow-hidden z-40">
              <div className="px-4 py-3 border-b border-border flex items-center justify-between">
                <div>
                  <p className="text-sm font-bold text-text-primary">Financial Alerts</p>
                  <p className="text-[11px] text-text-secondary">
                    {notifications.length} active {notifications.length === 1 ? 'insight' : 'insights'}
                  </p>
                </div>
                <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-bg-card border border-border text-text-secondary">
                  {currency}
                </span>
              </div>

              <div className="max-h-80 overflow-y-auto divide-y divide-border-subtle">
                {notifications.length === 0 ? (
                  <div className="p-6 text-center">
                    <CheckCircle2 className="w-6 h-6 text-accent-green mx-auto mb-2" />
                    <p className="text-sm font-medium text-text-primary">All accounts healthy</p>
                    <p className="text-xs text-text-secondary mt-0.5">
                      No budget overruns or urgent bills right now.
                    </p>
                  </div>
                ) : (
                  notifications.map((item) => {
                    const Icon =
                      item.severity === 'danger' || item.severity === 'warning'
                        ? AlertTriangle
                        : item.severity === 'success'
                          ? CheckCircle2
                          : CalendarClock;

                    const iconColor =
                      item.severity === 'danger'
                        ? 'text-accent-danger'
                        : item.severity === 'warning'
                          ? 'text-accent-warning'
                          : item.severity === 'success'
                            ? 'text-accent-green'
                            : 'text-accent-blue';

                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          setShowNotifications(false);
                          navigate(item.route);
                        }}
                        className="w-full text-left px-4 py-3 hover:bg-bg-hover transition-colors flex items-start gap-3"
                      >
                        <Icon className={`w-4 h-4 shrink-0 mt-0.5 ${iconColor}`} />
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-semibold text-text-primary">{item.title}</p>
                          <p className="text-xs text-text-secondary mt-0.5 leading-snug">
                            {item.description}
                          </p>
                        </div>
                      </button>
                    );
                  })
                )}
              </div>
            </div>
          )}
        </div>

        {/* Profile Menu */}
        <div className="relative" ref={profileRef}>
          <button
            type="button"
            onClick={() => {
              setShowProfileMenu((prev) => !prev);
              setShowNotifications(false);
            }}
            aria-label="Open profile menu"
            className="h-9 pl-1.5 pr-2.5 rounded-xl border border-border bg-bg-card hover:bg-bg-hover flex items-center gap-2 transition-colors"
          >
            <div className="w-6 h-6 rounded-lg bg-accent-green-soft text-accent-green text-[11px] font-bold flex items-center justify-center">
              {initials}
            </div>
            <span className="hidden sm:inline text-xs font-semibold text-text-primary max-w-[110px] truncate">
              {displayName.split(' ')[0]}
            </span>
          </button>

          {showProfileMenu && (
            <div className="absolute right-0 mt-2 w-60 max-w-[calc(100vw-1.5rem)] bank-card-elevated border border-border shadow-elevated overflow-hidden z-40">
              <div className="px-4 py-3 border-b border-border">
                <p className="text-sm font-bold text-text-primary truncate">{displayName}</p>
                <p className="text-xs text-text-secondary truncate">{displayEmail}</p>
              </div>
              <div className="p-1.5 space-y-0.5">
                <button
                  type="button"
                  onClick={() => {
                    setShowProfileMenu(false);
                    navigate('/settings');
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium text-text-primary hover:bg-bg-hover transition-colors"
                >
                  <UserIcon className="w-4 h-4 text-text-secondary" />
                  <span>Profile & Account</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowProfileMenu(false);
                    navigate('/settings');
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium text-text-primary hover:bg-bg-hover transition-colors"
                >
                  <Settings className="w-4 h-4 text-text-secondary" />
                  <span>Preferences ({currency})</span>
                </button>
                {isDemoMode && (
                  <button
                    type="button"
                    onClick={() => {
                      setShowProfileMenu(false);
                      onOpenSupabaseSetup();
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium text-accent-blue hover:bg-bg-hover transition-colors"
                  >
                    <Database className="w-4 h-4" />
                    <span>Connect Supabase</span>
                  </button>
                )}
                <div className="my-1 border-t border-border-subtle" />
                <button
                  type="button"
                  onClick={() => {
                    setShowProfileMenu(false);
                    void signOut();
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-semibold text-accent-danger hover:bg-accent-danger-soft transition-colors"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Sign Out</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
