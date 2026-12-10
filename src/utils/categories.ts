import {
  Briefcase,
  Building2,
  Car,
  CreditCard,
  Film,
  GraduationCap,
  HeartPulse,
  Laptop,
  MoreHorizontal,
  Plane,
  Receipt,
  ShoppingBag,
  TrendingUp,
  Utensils,
  Wallet,
  type LucideIcon,
} from 'lucide-react';
import type { ThemeMode } from '@/types';

export interface CategoryMeta {
  name: string;
  icon: LucideIcon;
  colorDark: string;
  colorLight: string;
}

export const CATEGORY_META: Record<string, CategoryMeta> = {
  // Income
  Salary: {
    name: 'Salary',
    icon: Briefcase,
    colorDark: '#36C991',
    colorLight: '#168D65',
  },
  Freelancing: {
    name: 'Freelancing',
    icon: Laptop,
    colorDark: '#4D9DE0',
    colorLight: '#367DBB',
  },
  Business: {
    name: 'Business',
    icon: Building2,
    colorDark: '#63D2B4',
    colorLight: '#1F9E78',
  },
  Investments: {
    name: 'Investments',
    icon: TrendingUp,
    colorDark: '#86B6F6',
    colorLight: '#2E6FA3',
  },
  // Expense
  Food: {
    name: 'Food',
    icon: Utensils,
    colorDark: '#36C991',
    colorLight: '#168D65',
  },
  Shopping: {
    name: 'Shopping',
    icon: ShoppingBag,
    colorDark: '#4D9DE0',
    colorLight: '#367DBB',
  },
  Transportation: {
    name: 'Transportation',
    icon: Car,
    colorDark: '#E5A952',
    colorLight: '#C97A1E',
  },
  Education: {
    name: 'Education',
    icon: GraduationCap,
    colorDark: '#8C9EFF',
    colorLight: '#4C5FD5',
  },
  Entertainment: {
    name: 'Entertainment',
    icon: Film,
    colorDark: '#A88BEB',
    colorLight: '#7C58C9',
  },
  Bills: {
    name: 'Bills',
    icon: Receipt,
    colorDark: '#F07878',
    colorLight: '#D95F68',
  },
  Healthcare: {
    name: 'Healthcare',
    icon: HeartPulse,
    colorDark: '#5CC9D6',
    colorLight: '#1F8E9C',
  },
  Travel: {
    name: 'Travel',
    icon: Plane,
    colorDark: '#78B6F0',
    colorLight: '#2F6DA6',
  },
  Other: {
    name: 'Other',
    icon: MoreHorizontal,
    colorDark: '#9BAFC1',
    colorLight: '#718096',
  },
  Overall: {
    name: 'Overall',
    icon: Wallet,
    colorDark: '#36C991',
    colorLight: '#168D65',
  },
};

export function getCategoryMeta(category: string, theme: ThemeMode = 'dark') {
  const meta = CATEGORY_META[category] ?? {
    name: category || 'Other',
    icon: CreditCard,
    colorDark: '#9BAFC1',
    colorLight: '#718096',
  };

  return {
    ...meta,
    color: theme === 'dark' ? meta.colorDark : meta.colorLight,
  };
}
