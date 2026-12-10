# Spendly — Midnight Banking Edition

> **Your Money. Your Control.**

A modern personal finance management platform built with React, TypeScript, Vite, Tailwind CSS, Framer Motion, Recharts, Lucide React, and Supabase (PostgreSQL + Auth + Row Level Security).

## Features

- **Midnight Banking Design System**: Calibrated Dark Mode (`#0B1420`) and Light Mode (`#F3F6F8`) with emerald green signature accents, zero theme-flash initialization, and `localStorage` persistence.
- **Financial Overview Dashboard**: Hero total balance card with embedded trend sparkline, Quick Actions deck, monthly KPI summary with animated counters, Daily/Weekly/Monthly/Yearly analytics, and recent ledger activity.
- **Full Transaction & Category Management**: Add, edit, delete, search, filter by date/type/category, and sort transactions across dedicated Income & Expense workspaces.
- **Budgets & Spending Alerts**: Monthly and category-level spending caps calculated from real transactions, live threshold warnings, and historical budget reviews.
- **Savings Goals & Contributions**: Create targets, log incremental contributions (auto-synced via PostgreSQL trigger), and inspect completed goals.
- **Recurring Payments**: Weekly, monthly, and yearly recurring schedules with active/paused toggles and one-click transaction logging.
- **Analytics & CSV Reports**: Deep annual cashflow intelligence, weekday patterns, category comparisons, printable statements, and RFC-4180 CSV exports.
- **Indian Number Formatting**: Default `INR (₹)` formatting with `en-IN` grouping (`₹1,24,500`) and multi-currency support.

## Supabase Setup

1. Create a new Supabase project at [supabase.com](https://supabase.com).
2. Open the **SQL Editor** in your Supabase dashboard and execute [`supabase/schema.sql`](./supabase/schema.sql).
   - Creates `profiles`, `transactions`, `budgets`, `savings_goals`, `savings_contributions`, and `recurring_payments`.
   - Provisions indexes, triggers (`handle_new_user`, `sync_savings_goal_on_contribution`, `set_updated_at`), and strict Row Level Security policies.
3. Copy `.env.example` to `.env` and add your project URL and public anon key:
   ```env
   VITE_SUPABASE_URL=https://your-project-id.supabase.co
   VITE_SUPABASE_ANON_KEY=your-public-anon-key
   ```
4. Never expose your `service_role` key in frontend code.

## Development

```bash
npm install
npm run dev
npm run build
npm test
```

> If `.env` credentials are not configured yet, Spendly provides an explicit **Preview Sandbox** on the sign-in screen so every feature can be tested locally via `localStorage`.
