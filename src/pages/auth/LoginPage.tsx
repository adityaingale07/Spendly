import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Eye, EyeOff, Lock, Mail } from 'lucide-react';
import { AuthLayout } from '@/components/auth/AuthLayout';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';

export const LoginPage: React.FC = () => {
  const navigate = useNavigate();
  const { signIn, isSupabaseReady, enterDemoMode } = useAuth();
  const { showToast } = useToast();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!email.trim() || !password) {
      setError('Please enter your email address and password.');
      return;
    }

    setSubmitting(true);
    const result = await signIn(email, password);
    setSubmitting(false);

    if (result.error) {
      setError(result.error);
      return;
    }

    showToast({
      title: 'Welcome back',
      description: 'Signed in to your Spendly account.',
      variant: 'success',
    });
    navigate('/', { replace: true });
  };

  return (
    <AuthLayout
      title="Sign in to Spendly"
      subtitle="Access your Midnight Banking workspace and real-time financial ledger."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="p-3 rounded-xl bg-accent-danger-soft border border-accent-danger/30 text-xs text-accent-danger font-medium">
            {error}
          </div>
        )}

        <div>
          <label htmlFor="login-email" className="block text-xs font-semibold text-text-secondary mb-1.5">
            Email Address
          </label>
          <div className="relative">
            <Mail className="w-4 h-4 text-text-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              id="login-email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@example.com"
              className="bank-input w-full pl-10 pr-3.5 py-2.5 text-sm"
            />
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label htmlFor="login-password" className="block text-xs font-semibold text-text-secondary">
              Password
            </label>
            <Link
              to="/forgot-password"
              className="text-xs font-semibold text-accent-blue hover:underline"
            >
              Forgot password?
            </Link>
          </div>
          <div className="relative">
            <Lock className="w-4 h-4 text-text-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              id="login-password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              className="bank-input w-full pl-10 pr-10 py-2.5 text-sm"
            />
            <button
              type="button"
              onClick={() => setShowPassword((s) => !s)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-text-muted hover:text-text-primary"
            >
              {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="w-full py-2.5 px-4 rounded-xl bg-accent-green text-accent-green-fg font-semibold text-sm flex items-center justify-center gap-2 hover:opacity-90 transition-opacity disabled:opacity-50"
        >
          <span>{submitting ? 'Authenticating...' : 'Sign In'}</span>
          <ArrowRight className="w-4 h-4" />
        </button>

        {isSupabaseReady && (
          <button
            type="button"
            onClick={() => {
              enterDemoMode();
              navigate('/', { replace: true });
            }}
            className="w-full py-2.5 px-4 rounded-xl border border-border bg-bg-elevated hover:bg-bg-hover text-text-primary font-semibold text-xs transition-colors"
          >
            Preview Demo Sandbox Instead
          </button>
        )}

        <p className="text-center text-xs text-text-secondary pt-2">
          New to Spendly?{' '}
          <Link to="/signup" className="font-semibold text-accent-green hover:underline">
            Create an account
          </Link>
        </p>
      </form>
    </AuthLayout>
  );
};
