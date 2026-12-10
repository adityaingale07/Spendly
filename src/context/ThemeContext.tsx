import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { ThemeMode } from '@/types';

const THEME_STORAGE_KEY = 'spendly_theme';

export interface ChartPalette {
  grid: string;
  axis: string;
  tooltipBg: string;
  tooltipBorder: string;
  tooltipText: string;
  income: string;
  expense: string;
  balance: string;
  savings: string;
  series: string[];
}

interface ThemeContextValue {
  theme: ThemeMode;
  isDark: boolean;
  setTheme: (theme: ThemeMode) => void;
  toggleTheme: () => void;
  chartPalette: ChartPalette;
}

const ThemeContext = createContext<ThemeContextValue | undefined>(undefined);

function applyThemeToDocument(theme: ThemeMode) {
  const root = document.documentElement;
  root.setAttribute('data-theme', theme);
  root.classList.toggle('dark', theme === 'dark');
  root.style.colorScheme = theme;
  root.style.backgroundColor = theme === 'dark' ? '#0B1420' : '#F3F6F8';
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) {
    meta.setAttribute('content', theme === 'dark' ? '#0B1420' : '#F3F6F8');
  }
}

function getInitialTheme(): ThemeMode {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'light' || saved === 'dark') {
      return saved;
    }
  } catch {
    // ignore storage errors
  }
  return 'dark';
}

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [theme, setThemeState] = useState<ThemeMode>(getInitialTheme);

  useEffect(() => {
    applyThemeToDocument(theme);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // ignore storage errors
    }
  }, [theme]);

  const setTheme = useCallback((next: ThemeMode) => {
    setThemeState(next);
  }, []);

  const toggleTheme = useCallback(() => {
    setThemeState((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  const chartPalette = useMemo<ChartPalette>(() => {
    if (theme === 'dark') {
      return {
        grid: '#26394A',
        axis: '#9BAFC1',
        tooltipBg: '#1C3042',
        tooltipBorder: '#324A5F',
        tooltipText: '#F5F8FC',
        income: '#36C991',
        expense: '#F07878',
        balance: '#4D9DE0',
        savings: '#36C991',
        series: ['#36C991', '#4D9DE0', '#E5A952', '#8C9EFF', '#F07878', '#5CC9D6', '#A88BEB', '#78B6F0'],
      };
    }
    return {
      grid: '#E3EAF0',
      axis: '#718096',
      tooltipBg: '#FFFFFF',
      tooltipBorder: '#CBD6E0',
      tooltipText: '#172536',
      income: '#168D65',
      expense: '#D95F68',
      balance: '#367DBB',
      savings: '#168D65',
      series: ['#168D65', '#367DBB', '#C97A1E', '#4C5FD5', '#D95F68', '#1F8E9C', '#7C58C9', '#2F6DA6'],
    };
  }, [theme]);

  const value = useMemo(
    () => ({
      theme,
      isDark: theme === 'dark',
      setTheme,
      toggleTheme,
      chartPalette,
    }),
    [theme, setTheme, toggleTheme, chartPalette]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
};

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return ctx;
}
