import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import { DEMO_ACTIVE_KEY, loadDemoState } from '@/services/demoData';
import type { CurrencyCode } from '@/types';

export interface AuthUser {
  id: string;
  email: string;
  fullName?: string;
}

interface AuthContextValue {
  user: AuthUser | null;
  session: Session | null;
  loading: boolean;
  isDemoMode: boolean;
  isSupabaseReady: boolean;
  isPasswordRecovery: boolean;
  signIn: (email: string, password: string) => Promise<{ error: string | null }>;
  signUp: (
    email: string,
    password: string,
    fullName: string,
    currency?: CurrencyCode
  ) => Promise<{ error: string | null; needsEmailConfirmation?: boolean }>;
  signOut: () => Promise<void>;
  requestPasswordReset: (email: string) => Promise<{ error: string | null }>;
  updatePassword: (newPassword: string) => Promise<{ error: string | null }>;
  enterDemoMode: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

function mapSupabaseUser(sbUser: User | null): AuthUser | null {
  if (!sbUser) return null;
  return {
    id: sbUser.id,
    email: sbUser.email ?? '',
    fullName:
      (sbUser.user_metadata?.full_name as string | undefined) ||
      sbUser.email?.split('@')[0] ||
      'Account Holder',
  };
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [isDemoMode, setIsDemoMode] = useState(false);
  const [isPasswordRecovery, setIsPasswordRecovery] = useState(false);

  const activateDemoUser = useCallback(() => {
    const demo = loadDemoState();
    setIsDemoMode(true);
    setUser({
      id: demo.profile.id,
      email: demo.profile.email,
      fullName: demo.profile.full_name,
    });
    setSession(null);
    try {
      localStorage.setItem(DEMO_ACTIVE_KEY, 'true');
    } catch {
      // ignore storage errors
    }
  }, []);

  useEffect(() => {
    let mounted = true;

    async function initAuth() {
      // Check if demo sandbox was active
      let demoSaved = false;
      try {
        demoSaved = localStorage.getItem(DEMO_ACTIVE_KEY) === 'true';
      } catch {
        demoSaved = false;
      }

      if (!isSupabaseConfigured || !supabase) {
        if (demoSaved && mounted) {
          activateDemoUser();
        }
        if (mounted) setLoading(false);
        return;
      }

      try {
        const { data } = await supabase.auth.getSession();
        if (!mounted) return;
        if (data.session?.user) {
          setSession(data.session);
          setUser(mapSupabaseUser(data.session.user));
          setIsDemoMode(false);
        } else if (demoSaved) {
          activateDemoUser();
        }
      } catch {
        if (demoSaved && mounted) {
          activateDemoUser();
        }
      } finally {
        if (mounted) setLoading(false);
      }
    }

    void initAuth();

    if (!isSupabaseConfigured || !supabase) {
      return () => {
        mounted = false;
      };
    }

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, nextSession) => {
      if (!mounted) return;
      if (event === 'PASSWORD_RECOVERY') {
        setIsPasswordRecovery(true);
      }
      if (nextSession?.user) {
        setSession(nextSession);
        setUser(mapSupabaseUser(nextSession.user));
        setIsDemoMode(false);
        try {
          localStorage.removeItem(DEMO_ACTIVE_KEY);
        } catch {
          // ignore
        }
      } else if (event === 'SIGNED_OUT') {
        setSession(null);
        setUser(null);
        setIsDemoMode(false);
        setIsPasswordRecovery(false);
      }
      setLoading(false);
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [activateDemoUser]);

  const signIn = useCallback(async (email: string, password: string) => {
    if (!supabase || !isSupabaseConfigured) {
      return {
        error:
          'Supabase credentials are not configured in .env yet. Configure VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY or launch Preview Sandbox.',
      };
    }
    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    if (error) return { error: error.message };
    setSession(data.session);
    setUser(mapSupabaseUser(data.user));
    setIsDemoMode(false);
    try {
      localStorage.removeItem(DEMO_ACTIVE_KEY);
    } catch {
      // ignore
    }
    return { error: null };
  }, []);

  const signUp = useCallback(
    async (email: string, password: string, fullName: string, currency: CurrencyCode = 'INR') => {
      if (!supabase || !isSupabaseConfigured) {
        return {
          error:
            'Supabase credentials are not configured in .env yet. Configure VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY or launch Preview Sandbox.',
        };
      }
      const savedTheme = (() => {
        try {
          return localStorage.getItem('spendly_theme') === 'light' ? 'light' : 'dark';
        } catch {
          return 'dark';
        }
      })();

      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          emailRedirectTo: `${window.location.origin}/login`,
          data: {
            full_name: fullName.trim(),
            currency,
            theme_preference: savedTheme,
          },
        },
      });
      if (error) return { error: error.message };
      const needsEmailConfirmation = Boolean(data.user && !data.session);
      if (data.session?.user) {
        setSession(data.session);
        setUser(mapSupabaseUser(data.session.user));
        setIsDemoMode(false);
      }
      return { error: null, needsEmailConfirmation };
    },
    []
  );

  const signOut = useCallback(async () => {
    try {
      localStorage.removeItem(DEMO_ACTIVE_KEY);
    } catch {
      // ignore
    }
    if (isDemoMode || !supabase) {
      setIsDemoMode(false);
      setUser(null);
      setSession(null);
      return;
    }
    await supabase.auth.signOut();
    setUser(null);
    setSession(null);
  }, [isDemoMode]);

  const requestPasswordReset = useCallback(async (email: string) => {
    if (!supabase || !isSupabaseConfigured) {
      return {
        error: 'Supabase is not configured yet. Password recovery requires live Supabase Auth.',
      };
    }
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    if (error) return { error: error.message };
    return { error: null };
  }, []);

  const updatePassword = useCallback(
    async (newPassword: string) => {
      if (isDemoMode) {
        return { error: 'Password changes are disabled in Demo Sandbox mode.' };
      }
      if (!supabase || !isSupabaseConfigured) {
        return { error: 'Supabase is not configured yet.' };
      }
      const { error } = await supabase.auth.updateUser({ password: newPassword });
      if (error) return { error: error.message };
      setIsPasswordRecovery(false);
      return { error: null };
    },
    [isDemoMode]
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      session,
      loading,
      isDemoMode,
      isSupabaseReady: isSupabaseConfigured,
      isPasswordRecovery,
      signIn,
      signUp,
      signOut,
      requestPasswordReset,
      updatePassword,
      enterDemoMode: activateDemoUser,
    }),
    [
      user,
      session,
      loading,
      isDemoMode,
      isPasswordRecovery,
      signIn,
      signUp,
      signOut,
      requestPasswordReset,
      updatePassword,
      activateDemoUser,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
