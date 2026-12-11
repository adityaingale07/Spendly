import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const ROOT_DIR = path.resolve(import.meta.dirname, '..', 'src');

const AUTH_FILES = [
  'components/auth/AuthLayout.tsx',
  'pages/auth/LoginPage.tsx',
  'pages/auth/SignupPage.tsx',
  'pages/auth/ForgotPasswordPage.tsx',
  'pages/auth/ResetPasswordPage.tsx',
  'context/AuthContext.tsx',
];

describe('Authentication UI privacy and setup removal', () => {
  it('removes Setup Guide button, modal, and public .env/config instructions from auth screens', () => {
    for (const relPath of AUTH_FILES) {
      const content = fs.readFileSync(path.join(ROOT_DIR, relPath), 'utf8');
      expect(content).not.toContain('SupabaseSetupModal');
      expect(content).not.toContain('Setup Guide');
      expect(content).not.toContain('View Setup Instructions');
      expect(content).not.toContain('VITE_SUPABASE_URL');
      expect(content).not.toContain('VITE_SUPABASE_ANON_KEY');
      expect(content).not.toContain('schema.sql');
      expect(content).not.toContain('.env');
    }
  });

  it('preserves login, signup, forgot-password, theme toggle, and demo sandbox controls', () => {
    const authLayout = fs.readFileSync(
      path.join(ROOT_DIR, 'components/auth/AuthLayout.tsx'),
      'utf8'
    );
    expect(authLayout).toContain('ThemeToggle');
    expect(authLayout).toContain('SpendlyLogo');
    expect(authLayout).toContain('enterDemoMode');
    expect(authLayout).toContain('Launch Preview Sandbox');

    const loginPage = fs.readFileSync(
      path.join(ROOT_DIR, 'pages/auth/LoginPage.tsx'),
      'utf8'
    );
    expect(loginPage).toContain('Preview Demo Sandbox Instead');
    expect(loginPage).toContain('/forgot-password');
    expect(loginPage).toContain('/signup');

    // SupabaseSetupModal remains intact for authenticated Settings / AppLayout usage
    expect(
      fs.existsSync(path.join(ROOT_DIR, 'components/modals/SupabaseSetupModal.tsx'))
    ).toBe(true);
  });
});
