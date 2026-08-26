# dimeWallet

A clean wallet / budgeting app for tracking **expenses**, **income**, **investments**, and **payables** (bills, subscriptions, loans, and credit). Built with Next.js, Supabase Auth + Postgres, and Tailwind — free-tier friendly for portfolio demos.

## Features

- Email/password auth (Supabase Auth)
- Per-user data with Row Level Security
- Dashboard summary + income vs expenses chart
- CRUD for all money modules
- Delete-your-data from Settings (login stays)
- Optional sample data, only for the account in `DEMO_OWNER_USER_ID`
- Wallet accounts with icons (Cash, GCash, Maya, banks, credit cards, and Pay Later)
- Country-based currency
- Dark mode by default, warm beige light theme
- Responsive sidebar + mobile nav

## Stack

- Next.js (App Router) + TypeScript
- Tailwind CSS + shadcn/ui
- Supabase (Auth + Postgres)
- Server Actions for all writes
- Recharts (dashboard)



## Setup



### 1. Install

```bash
npm install
```



### 2. Create a free Supabase project

1. Go to [supabase.com](https://supabase.com) and create a project. WaB8HqMcLS9O0WiZ
2. In **Authentication → Providers**, keep Email enabled.
3. Optional for local testing: under **Authentication → Providers → Email**, disable “Confirm email” so sign-up works immediately.
4. Open **SQL Editor**, paste and run `[supabase/migrations/001_init.sql](supabase/migrations/001_init.sql)`.
   If you already ran an older `001_init.sql`, also run `[supabase/migrations/002_wallets_profiles.sql](supabase/migrations/002_wallets_profiles.sql)`.
   For bills vs debts types, also run `[supabase/migrations/003_payables_kinds.sql](supabase/migrations/003_payables_kinds.sql)`.
   For credit cards and Pay Later, also run `[supabase/migrations/004_credit_accounts.sql](supabase/migrations/004_credit_accounts.sql)`.
   For picking which swipes to pay on a statement, also run `[supabase/migrations/006_transfer_charge_ids.sql](supabase/migrations/006_transfer_charge_ids.sql)`.
   To pay a bill from an expense, also run `[supabase/migrations/007_expense_bill.sql](supabase/migrations/007_expense_bill.sql)`.



### 3. Environment variables

Copy `.env.example` to `.env.local`:

```bash
cp .env.example .env.local
```

Fill in from Supabase **Project Settings → API**:

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `DEMO_OWNER_USER_ID` (optional — your Auth user UUID, so only you can load sample data)



### 4. Run locally

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Deploy on Vercel (free Hobby)

1. Push this repo to GitHub.
2. Import the project in [Vercel](https://vercel.com).
3. Add the same env vars in Vercel Project Settings (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, and optionally `DEMO_OWNER_USER_ID`).
4. In Supabase **Authentication → URL Configuration**, add your Vercel URL to **Site URL** and **Redirect URLs** (e.g. `https://your-app.vercel.app/`**).
5. Deploy.

No paid auth vendor required — Supabase free tier + Vercel Hobby is enough for a portfolio demo.

## Project structure

```
src/app/(app)/     # Protected pages (dashboard, modules, settings)
src/app/sign-in    # Auth
src/lib/db         # Data access
src/lib/actions    # Server Actions
src/components     # UI
supabase/migrations
```



## License

MIT — use it in your portfolio.