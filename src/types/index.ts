export type ThemeMode = 'dark' | 'light';

export type CurrencyCode = 'INR' | 'USD' | 'EUR' | 'GBP' | 'AED' | 'SGD';

export type DateFormatOption = 'DD/MM/YYYY' | 'MM/DD/YYYY' | 'YYYY-MM-DD';

export type TransactionType = 'income' | 'expense';

export type RecurringFrequency = 'weekly' | 'monthly' | 'yearly';

export type TimeframeFilter = 'daily' | 'weekly' | 'monthly' | 'yearly';

export const INCOME_CATEGORIES = [
  'Salary',
  'Freelancing',
  'Business',
  'Investments',
  'Other',
] as const;

export const EXPENSE_CATEGORIES = [
  'Food',
  'Shopping',
  'Transportation',
  'Education',
  'Entertainment',
  'Bills',
  'Healthcare',
  'Travel',
  'Other',
] as const;

export const PAYMENT_METHODS = [
  'UPI',
  'Bank Transfer',
  'Credit Card',
  'Debit Card',
  'Net Banking',
  'Cash',
  'Wallet',
] as const;

export type IncomeCategory = (typeof INCOME_CATEGORIES)[number];
export type ExpenseCategory = (typeof EXPENSE_CATEGORIES)[number];
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

export interface UserProfile {
  id: string;
  full_name: string;
  email: string;
  avatar_url?: string | null;
  currency: CurrencyCode;
  theme_preference: ThemeMode;
  opening_balance: number;
  monthly_income_target: number;
  date_format: DateFormatOption;
  default_payment_method: string;
  created_at: string;
  updated_at: string;
}

export interface Transaction {
  id: string;
  user_id: string;
  title: string;
  amount: number;
  type: TransactionType;
  category: string;
  date: string; // YYYY-MM-DD
  payment_method: string;
  notes: string;
  created_at: string;
  updated_at: string;
}

export interface TransactionInput {
  title: string;
  amount: number;
  type: TransactionType;
  category: string;
  date: string;
  payment_method: string;
  notes?: string;
}

export interface Budget {
  id: string;
  user_id: string;
  category: string; // 'Overall' or expense category
  amount: number;
  month: number; // 1-12
  year: number;
  notes?: string;
  created_at: string;
  updated_at: string;
}

export interface BudgetInput {
  category: string;
  amount: number;
  month: number;
  year: number;
  notes?: string;
}

export interface SavingsGoal {
  id: string;
  user_id: string;
  title: string;
  target_amount: number;
  current_amount: number;
  target_date: string | null;
  category: string;
  status: 'active' | 'completed';
  notes?: string;
  created_at: string;
  updated_at: string;
}

export interface SavingsGoalInput {
  title: string;
  target_amount: number;
  current_amount?: number;
  target_date?: string | null;
  category?: string;
  notes?: string;
}

export interface SavingsContribution {
  id: string;
  user_id: string;
  goal_id: string;
  amount: number;
  date: string;
  notes?: string;
  created_at: string;
}

export interface SavingsContributionInput {
  goal_id: string;
  amount: number;
  date: string;
  notes?: string;
}

export interface RecurringPayment {
  id: string;
  user_id: string;
  title: string;
  amount: number;
  type: TransactionType;
  category: string;
  frequency: RecurringFrequency;
  next_payment_date: string;
  payment_method: string;
  is_active: boolean;
  notes?: string;
  created_at: string;
  updated_at: string;
}

export interface RecurringPaymentInput {
  title: string;
  amount: number;
  type: TransactionType;
  category: string;
  frequency: RecurringFrequency;
  next_payment_date: string;
  payment_method: string;
  is_active: boolean;
  notes?: string;
}

export interface AppNotification {
  id: string;
  title: string;
  description: string;
  severity: 'info' | 'warning' | 'danger' | 'success';
  route: string;
  timestamp: string;
}

export type ResetScope = 'transactions' | 'financial_data' | 'start_fresh';

export interface ResetResult {
  scope: ResetScope;
  deleted_transactions: number;
  deleted_budgets: number;
  deleted_savings_goals: number;
  deleted_savings_contributions: number;
  deleted_recurring_payments: number;
}
