import React from 'react';
import { Moon, Sun } from 'lucide-react';
import { useTheme } from '@/context/ThemeContext';

interface ThemeToggleProps {
  variant?: 'icon' | 'segmented';
}

export const ThemeToggle: React.FC<ThemeToggleProps> = ({ variant = 'icon' }) => {
  const { theme, toggleTheme, setTheme } = useTheme();

  if (variant === 'segmented') {
    return (
      <div
        className="inline-flex items-center p-1 rounded-xl bg-bg-elevated border border-border"
        role="group"
        aria-label="Theme selection"
      >
        <button
          type="button"
          onClick={() => setTheme('dark')}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
            theme === 'dark'
              ? 'bg-bg-card text-accent-green border border-border shadow-sm'
              : 'text-text-secondary hover:text-text-primary'
          }`}
        >
          <Moon className="w-3.5 h-3.5" />
          <span>Dark</span>
        </button>
        <button
          type="button"
          onClick={() => setTheme('light')}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
            theme === 'light'
              ? 'bg-bg-card text-accent-green border border-border shadow-sm'
              : 'text-text-secondary hover:text-text-primary'
          }`}
        >
          <Sun className="w-3.5 h-3.5" />
          <span>Light</span>
        </button>
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
      title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
      className="h-9 w-9 rounded-xl border border-border bg-bg-card hover:bg-bg-hover text-text-secondary hover:text-text-primary flex items-center justify-center transition-colors"
    >
      {theme === 'dark' ? (
        <Sun className="w-4 h-4 text-accent-green" />
      ) : (
        <Moon className="w-4 h-4 text-accent-blue" />
      )}
    </button>
  );
};
