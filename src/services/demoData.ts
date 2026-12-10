import type {
  Budget,
  RecurringPayment,
  SavingsContribution,
  SavingsGoal,
  Transaction,
  UserProfile,
} from '@/types';

export interface DemoStoreState {
  profile: UserProfile;
  transactions: Transaction[];
  budgets: Budget[];
  savingsGoals: SavingsGoal[];
  savingsContributions: SavingsContribution[];
  recurringPayments: RecurringPayment[];
}

export const DEMO_STORAGE_KEY = 'spendly_demo_sandbox_v2';
export const DEMO_ACTIVE_KEY = 'spendly_demo_active_v2';

function makeDate(monthsAgo: number, day: number): string {
  const now = new Date();
  const target = new Date(now.getFullYear(), now.getMonth() - monthsAgo, 1);
  const maxDay = new Date(target.getFullYear(), target.getMonth() + 1, 0).getDate();
  const safeDay = Math.min(day, maxDay);
  const y = target.getFullYear();
  const m = String(target.getMonth() + 1).padStart(2, '0');
  const d = String(safeDay).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function makeFutureDate(daysAhead: number): string {
  const now = new Date();
  now.setDate(now.getDate() + daysAhead);
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function createInitialDemoState(): DemoStoreState {
  const now = new Date();
  const nowIso = now.toISOString();
  const currMonth = now.getMonth() + 1;
  const currYear = now.getFullYear();
  const prevDate = new Date(currYear, now.getMonth() - 1, 1);
  const prevMonth = prevDate.getMonth() + 1;
  const prevYear = prevDate.getFullYear();
  const demoUserId = 'demo-user-0001-spendly';

  const profile: UserProfile = {
    id: demoUserId,
    full_name: 'Aarav Mehta',
    email: 'aarav.mehta@spendly.finance',
    avatar_url: null,
    currency: 'INR',
    theme_preference: 'dark',
    opening_balance: 285000,
    monthly_income_target: 185000,
    date_format: 'DD/MM/YYYY',
    default_payment_method: 'UPI',
    created_at: nowIso,
    updated_at: nowIso,
  };

  const transactions: Transaction[] = [
    // Current month
    {
      id: 'tx-c1',
      user_id: demoUserId,
      title: 'Monthly Tech Lead Salary',
      amount: 145000,
      type: 'income',
      category: 'Salary',
      date: makeDate(0, 1),
      payment_method: 'Bank Transfer',
      notes: 'Net salary credit after TDS',
      created_at: nowIso,
      updated_at: nowIso,
    },
    {
      id: 'tx-c2',
      user_id: demoUserId,
      title: 'Fintech Architecture Advisory',
      amount: 34000,
      type: 'income',
      category: 'Freelancing',
      date: makeDate(0, 6),
      payment_method: 'Bank Transfer',
      notes: 'Q4 advisory retainer',
      created_at: nowIso,
      updated_at: nowIso,
    },
    {
      id: 'tx-c3',
      user_id: demoUserId,
      title: 'Dividend & Index Yield',
      amount: 8500,
      type: 'income',
      category: 'Investments',
      date: makeDate(0, 9),
      payment_method: 'Net Banking',
      notes: 'Quarterly mutual fund payout',
      created_at: nowIso,
      updated_at: nowIso,
    },
    {
      id: 'tx-c4',
      user_id: demoUserId,
      title: 'Apartment Rent & Maintenance',
      amount: 28500,
      type: 'expense',
      category: 'Bills',
      date: makeDate(0, 2),
      payment_method: 'Bank Transfer',
      notes: 'Monthly lease & society charges',
      created_at: nowIso,
      updated_at: nowIso,
    },
    {
      id: 'tx-c5',
      user_id: demoUserId,
      title: 'Whole Foods & Organic Groceries',
      amount: 7420,
      type: 'expense',
      category: 'Food',
      date: makeDate(0, 4),
      payment_method: 'UPI',
      notes: 'Weekly kitchen essentials',
      created_at: nowIso,
      updated_at: nowIso,
    },
    {
      id: 'tx-c6',
      user_id: demoUserId,
      title: 'Electricity, Fiber & Gas',
      amount: 4380,
      type: 'expense',
      category: 'Bills',
      date: makeDate(0, 5),
      payment_method: 'UPI',
      notes: 'Utility auto-debit',
      created_at: nowIso,
      updated_at: nowIso,
    },
    {
      id: 'tx-c7',
      user_id: demoUserId,
      title: 'Metro Card & Airport Cab',
      amount: 3250,
      type: 'expense',
      category: 'Transportation',
      date: makeDate(0, 7),
      payment_method: 'UPI',
      notes: 'Client travel & daily commute',
      created_at: nowIso,
      updated_at: nowIso,
    },
    {
      id: 'tx-c8',
      user_id: demoUserId,
      title: 'Winter Apparel & Footwear',
      amount: 11800,
      type: 'expense',
      category: 'Shopping',
      date: makeDate(0, 8),
      payment_method: 'Credit Card',
      notes: 'Seasonal wardrobe refresh',
      created_at: nowIso,
      updated_at: nowIso,
    },
    {
      id: 'tx-c9',
      user_id: demoUserId,
      title: 'Annual Health Checkup Panel',
      amount: 4950,
      type: 'expense',
      category: 'Healthcare',
      date: makeDate(0, 9),
      payment_method: 'Debit Card',
      notes: 'Preventive diagnostics',
      created_at: nowIso,
      updated_at: nowIso,
    },
    {
      id: 'tx-c10',
      user_id: demoUserId,
      title: 'Fine Dining & Team Coffee',
      amount: 3650,
      type: 'expense',
      category: 'Food',
      date: makeDate(0, 10),
      payment_method: 'Credit Card',
      notes: 'Weekend dinner',
      created_at: nowIso,
      updated_at: nowIso,
    },

    // Previous month (Month - 1)
    {
      id: 'tx-p1',
      user_id: demoUserId,
      title: 'Monthly Tech Lead Salary',
      amount: 145000,
      type: 'income',
      category: 'Salary',
      date: makeDate(1, 1),
      payment_method: 'Bank Transfer',
      notes: 'Regular salary credit',
      created_at: nowIso,
      updated_at: nowIso,
    },
    {
      id: 'tx-p2',
      user_id: demoUserId,
      title: 'UI Systems Workshop',
      amount: 22000,
      type: 'income',
      category: 'Freelancing',
      date: makeDate(1, 14),
      payment_method: 'Bank Transfer',
      notes: 'Corporate design sprint',
      created_at: nowIso,
      updated_at: nowIso,
    },
    {
      id: 'tx-p3',
      user_id: demoUserId,
      title: 'Apartment Rent & Maintenance',
      amount: 28500,
      type: 'expense',
      category: 'Bills',
      date: makeDate(1, 2),
      payment_method: 'Bank Transfer',
      notes: 'Monthly lease',
      created_at: nowIso,
      updated_at: nowIso,
    },
    {
      id: 'tx-p4',
      user_id: demoUserId,
      title: 'Groceries & Cafes',
      amount: 12400,
      type: 'expense',
      category: 'Food',
      date: makeDate(1, 10),
      payment_method: 'UPI',
      notes: 'Monthly dining & groceries',
      created_at: nowIso,
      updated_at: nowIso,
    },
    {
      id: 'tx-p5',
      user_id: demoUserId,
      title: 'Cloud Architecture Certification',
      amount: 14500,
      type: 'expense',
      category: 'Education',
      date: makeDate(1, 17),
      payment_method: 'Credit Card',
      notes: 'Exam voucher & study material',
      created_at: nowIso,
      updated_at: nowIso,
    },
    {
      id: 'tx-p6',
      user_id: demoUserId,
      title: 'Goa Weekend Flight & Stay',
      amount: 24800,
      type: 'expense',
      category: 'Travel',
      date: makeDate(1, 22),
      payment_method: 'Credit Card',
      notes: 'Short getaway',
      created_at: nowIso,
      updated_at: nowIso,
    },
    {
      id: 'tx-p7',
      user_id: demoUserId,
      title: 'IMAX & Streaming Passes',
      amount: 3100,
      type: 'expense',
      category: 'Entertainment',
      date: makeDate(1, 25),
      payment_method: 'UPI',
      notes: 'Cinema & music',
      created_at: nowIso,
      updated_at: nowIso,
    },

    // Month - 2
    {
      id: 'tx-m2-1',
      user_id: demoUserId,
      title: 'Monthly Tech Lead Salary',
      amount: 140000,
      type: 'income',
      category: 'Salary',
      date: makeDate(2, 1),
      payment_method: 'Bank Transfer',
      notes: 'Salary credit',
      created_at: nowIso,
      updated_at: nowIso,
    },
    {
      id: 'tx-m2-2',
      user_id: demoUserId,
      title: 'Apartment Rent & Utilities',
      amount: 32400,
      type: 'expense',
      category: 'Bills',
      date: makeDate(2, 3),
      payment_method: 'Bank Transfer',
      notes: 'Rent + internet + electricity',
      created_at: nowIso,
      updated_at: nowIso,
    },
    {
      id: 'tx-m2-3',
      user_id: demoUserId,
      title: 'Groceries & Dining',
      amount: 11200,
      type: 'expense',
      category: 'Food',
      date: makeDate(2, 15),
      payment_method: 'UPI',
      notes: 'Monthly food spend',
      created_at: nowIso,
      updated_at: nowIso,
    },
    {
      id: 'tx-m2-4',
      user_id: demoUserId,
      title: 'Fuel & Cab Rides',
      amount: 4600,
      type: 'expense',
      category: 'Transportation',
      date: makeDate(2, 19),
      payment_method: 'UPI',
      notes: 'Fuel & city travel',
      created_at: nowIso,
      updated_at: nowIso,
    },

    // Month - 3
    {
      id: 'tx-m3-1',
      user_id: demoUserId,
      title: 'Monthly Tech Lead Salary',
      amount: 140000,
      type: 'income',
      category: 'Salary',
      date: makeDate(3, 1),
      payment_method: 'Bank Transfer',
      notes: 'Salary credit',
      created_at: nowIso,
      updated_at: nowIso,
    },
    {
      id: 'tx-m3-2',
      user_id: demoUserId,
      title: 'Product Audit Retainer',
      amount: 28000,
      type: 'income',
      category: 'Business',
      date: makeDate(3, 18),
      payment_method: 'Bank Transfer',
      notes: 'Consulting invoice #104',
      created_at: nowIso,
      updated_at: nowIso,
    },
    {
      id: 'tx-m3-3',
      user_id: demoUserId,
      title: 'Rent & Housing',
      amount: 28500,
      type: 'expense',
      category: 'Bills',
      date: makeDate(3, 2),
      payment_method: 'Bank Transfer',
      notes: 'Monthly lease',
      created_at: nowIso,
      updated_at: nowIso,
    },
    {
      id: 'tx-m3-4',
      user_id: demoUserId,
      title: 'Noise-Cancelling Headphones',
      amount: 21500,
      type: 'expense',
      category: 'Shopping',
      date: makeDate(3, 12),
      payment_method: 'Credit Card',
      notes: 'Workstation upgrade',
      created_at: nowIso,
      updated_at: nowIso,
    },
  ];

  const budgets: Budget[] = [
    {
      id: 'bdg-1',
      user_id: demoUserId,
      category: 'Overall',
      amount: 75000,
      month: currMonth,
      year: currYear,
      notes: 'Target monthly living expenses',
      created_at: nowIso,
      updated_at: nowIso,
    },
    {
      id: 'bdg-2',
      user_id: demoUserId,
      category: 'Food',
      amount: 14000,
      month: currMonth,
      year: currYear,
      notes: 'Groceries and dining out',
      created_at: nowIso,
      updated_at: nowIso,
    },
    {
      id: 'bdg-3',
      user_id: demoUserId,
      category: 'Bills',
      amount: 34000,
      month: currMonth,
      year: currYear,
      notes: 'Rent, electricity, and fiber',
      created_at: nowIso,
      updated_at: nowIso,
    },
    {
      id: 'bdg-4',
      user_id: demoUserId,
      category: 'Shopping',
      amount: 12000,
      month: currMonth,
      year: currYear,
      notes: 'Apparel & lifestyle',
      created_at: nowIso,
      updated_at: nowIso,
    },
    {
      id: 'bdg-5',
      user_id: demoUserId,
      category: 'Transportation',
      amount: 6000,
      month: currMonth,
      year: currYear,
      notes: 'Commute and cabs',
      created_at: nowIso,
      updated_at: nowIso,
    },
    // Previous month historical budgets
    {
      id: 'bdg-prev-1',
      user_id: demoUserId,
      category: 'Overall',
      amount: 80000,
      month: prevMonth,
      year: prevYear,
      notes: 'Previous month total ceiling',
      created_at: nowIso,
      updated_at: nowIso,
    },
    {
      id: 'bdg-prev-2',
      user_id: demoUserId,
      category: 'Food',
      amount: 14000,
      month: prevMonth,
      year: prevYear,
      notes: 'Groceries & dining',
      created_at: nowIso,
      updated_at: nowIso,
    },
  ];

  const savingsGoals: SavingsGoal[] = [
    {
      id: 'goal-1',
      user_id: demoUserId,
      title: '6-Month Emergency Reserve',
      target_amount: 450000,
      current_amount: 325000,
      target_date: makeFutureDate(180),
      category: 'Emergency Fund',
      status: 'active',
      notes: 'High-liquidity sweep-in FD & treasury',
      created_at: nowIso,
      updated_at: nowIso,
    },
    {
      id: 'goal-2',
      user_id: demoUserId,
      title: 'Japan Autumn Expedition',
      target_amount: 220000,
      current_amount: 145000,
      target_date: makeFutureDate(260),
      category: 'Travel',
      status: 'active',
      notes: 'Flights, JR Pass, and Kyoto stays',
      created_at: nowIso,
      updated_at: nowIso,
    },
    {
      id: 'goal-3',
      user_id: demoUserId,
      title: 'Studio Workstation Upgrade',
      target_amount: 120000,
      current_amount: 120000,
      target_date: makeDate(1, 20),
      category: 'Hardware',
      status: 'completed',
      notes: 'Fully funded ahead of schedule',
      created_at: nowIso,
      updated_at: nowIso,
    },
  ];

  const savingsContributions: SavingsContribution[] = [
    {
      id: 'sc-1',
      user_id: demoUserId,
      goal_id: 'goal-1',
      amount: 25000,
      date: makeDate(0, 3),
      notes: 'Monthly automated reserve transfer',
      created_at: nowIso,
    },
    {
      id: 'sc-2',
      user_id: demoUserId,
      goal_id: 'goal-1',
      amount: 50000,
      date: makeDate(1, 5),
      notes: 'Bonus allocation',
      created_at: nowIso,
    },
    {
      id: 'sc-3',
      user_id: demoUserId,
      goal_id: 'goal-2',
      amount: 20000,
      date: makeDate(0, 6),
      notes: 'Advisory fee set-aside',
      created_at: nowIso,
    },
  ];

  const recurringPayments: RecurringPayment[] = [
    {
      id: 'rec-1',
      user_id: demoUserId,
      title: 'Apartment Lease Payment',
      amount: 28500,
      type: 'expense',
      category: 'Bills',
      frequency: 'monthly',
      next_payment_date: makeFutureDate(4),
      payment_method: 'Bank Transfer',
      is_active: true,
      notes: 'Auto-mandate on 2nd of every month',
      created_at: nowIso,
      updated_at: nowIso,
    },
    {
      id: 'rec-2',
      user_id: demoUserId,
      title: 'Fiber Broadband & Cloud Storage',
      amount: 1499,
      type: 'expense',
      category: 'Bills',
      frequency: 'monthly',
      next_payment_date: makeFutureDate(6),
      payment_method: 'UPI',
      is_active: true,
      notes: 'Gigabit home fiber + 2TB backup',
      created_at: nowIso,
      updated_at: nowIso,
    },
    {
      id: 'rec-3',
      user_id: demoUserId,
      title: 'Health & Term Protection',
      amount: 24500,
      type: 'expense',
      category: 'Healthcare',
      frequency: 'yearly',
      next_payment_date: makeFutureDate(48),
      payment_method: 'Net Banking',
      is_active: true,
      notes: 'Annual comprehensive cover',
      created_at: nowIso,
      updated_at: nowIso,
    },
    {
      id: 'rec-4',
      user_id: demoUserId,
      title: 'Organic Produce Box',
      amount: 1850,
      type: 'expense',
      category: 'Food',
      frequency: 'weekly',
      next_payment_date: makeFutureDate(3),
      payment_method: 'UPI',
      is_active: true,
      notes: 'Every Sunday morning delivery',
      created_at: nowIso,
      updated_at: nowIso,
    },
    {
      id: 'rec-5',
      user_id: demoUserId,
      title: 'Streaming & Music Bundle',
      amount: 649,
      type: 'expense',
      category: 'Entertainment',
      frequency: 'monthly',
      next_payment_date: makeFutureDate(16),
      payment_method: 'Credit Card',
      is_active: false,
      notes: 'Paused for this quarter',
      created_at: nowIso,
      updated_at: nowIso,
    },
  ];

  return {
    profile,
    transactions,
    budgets,
    savingsGoals,
    savingsContributions,
    recurringPayments,
  };
}

export function loadDemoState(): DemoStoreState {
  try {
    const raw = localStorage.getItem(DEMO_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as DemoStoreState;
      if (parsed && parsed.profile && Array.isArray(parsed.transactions)) {
        return parsed;
      }
    }
  } catch {
    // ignore corrupted local storage
  }
  const fresh = createInitialDemoState();
  saveDemoState(fresh);
  return fresh;
}

export function saveDemoState(state: DemoStoreState): void {
  try {
    localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore quota errors
  }
}

export function resetDemoState(): DemoStoreState {
  const fresh = createInitialDemoState();
  saveDemoState(fresh);
  return fresh;
}
