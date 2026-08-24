-- dimeWallet schema + RLS
-- Run in Supabase SQL Editor (or via supabase db push)

create extension if not exists "pgcrypto";

-- Expenses
create table if not exists public.expenses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  amount_cents integer not null check (amount_cents > 0),
  category text not null,
  note text,
  date date not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Income
create table if not exists public.income (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  amount_cents integer not null check (amount_cents > 0),
  source text not null,
  note text,
  date date not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Investments
create table if not exists public.investments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null,
  type text not null,
  value_cents integer not null check (value_cents > 0),
  note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Debts
create table if not exists public.debts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null,
  balance_cents integer not null check (balance_cents > 0),
  interest_rate numeric(5, 2),
  min_payment_cents integer,
  due_day integer check (due_day is null or (due_day >= 1 and due_day <= 31)),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Bills
create table if not exists public.bills (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null,
  amount_cents integer not null check (amount_cents > 0),
  due_date date not null,
  is_recurring boolean not null default true,
  is_paid boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists expenses_user_date_idx on public.expenses (user_id, date desc);
create index if not exists income_user_date_idx on public.income (user_id, date desc);
create index if not exists investments_user_idx on public.investments (user_id);
create index if not exists debts_user_idx on public.debts (user_id);
create index if not exists bills_user_due_idx on public.bills (user_id, due_date);

alter table public.expenses enable row level security;
alter table public.income enable row level security;
alter table public.investments enable row level security;
alter table public.debts enable row level security;
alter table public.bills enable row level security;

-- Expenses policies
create policy "expenses_select_own" on public.expenses
  for select using (auth.uid() = user_id);
create policy "expenses_insert_own" on public.expenses
  for insert with check (auth.uid() = user_id);
create policy "expenses_update_own" on public.expenses
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "expenses_delete_own" on public.expenses
  for delete using (auth.uid() = user_id);

-- Income policies
create policy "income_select_own" on public.income
  for select using (auth.uid() = user_id);
create policy "income_insert_own" on public.income
  for insert with check (auth.uid() = user_id);
create policy "income_update_own" on public.income
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "income_delete_own" on public.income
  for delete using (auth.uid() = user_id);

-- Investments policies
create policy "investments_select_own" on public.investments
  for select using (auth.uid() = user_id);
create policy "investments_insert_own" on public.investments
  for insert with check (auth.uid() = user_id);
create policy "investments_update_own" on public.investments
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "investments_delete_own" on public.investments
  for delete using (auth.uid() = user_id);

-- Debts policies
create policy "debts_select_own" on public.debts
  for select using (auth.uid() = user_id);
create policy "debts_insert_own" on public.debts
  for insert with check (auth.uid() = user_id);
create policy "debts_update_own" on public.debts
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "debts_delete_own" on public.debts
  for delete using (auth.uid() = user_id);

-- Bills policies
create policy "bills_select_own" on public.bills
  for select using (auth.uid() = user_id);
create policy "bills_insert_own" on public.bills
  for insert with check (auth.uid() = user_id);
create policy "bills_update_own" on public.bills
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "bills_delete_own" on public.bills
  for delete using (auth.uid() = user_id);

-- Profiles (country + currency)
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  country text not null default 'PH',
  currency text not null default 'PHP',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Wallet accounts (Cash, GCash, banks, etc.)
create table if not exists public.accounts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null,
  icon text not null default 'wallet',
  color text not null default 'stone',
  starting_balance_cents integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.expenses
  add column if not exists account_id uuid references public.accounts (id) on delete set null;

alter table public.income
  add column if not exists account_id uuid references public.accounts (id) on delete set null;

create index if not exists accounts_user_idx on public.accounts (user_id);
create index if not exists expenses_account_idx on public.expenses (account_id);
create index if not exists income_account_idx on public.income (account_id);

alter table public.profiles enable row level security;
alter table public.accounts enable row level security;

create policy "profiles_select_own" on public.profiles
  for select using (auth.uid() = id);
create policy "profiles_insert_own" on public.profiles
  for insert with check (auth.uid() = id);
create policy "profiles_update_own" on public.profiles
  for update using (auth.uid() = id) with check (auth.uid() = id);

create policy "accounts_select_own" on public.accounts
  for select using (auth.uid() = user_id);
create policy "accounts_insert_own" on public.accounts
  for insert with check (auth.uid() = user_id);
create policy "accounts_update_own" on public.accounts
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "accounts_delete_own" on public.accounts
  for delete using (auth.uid() = user_id);

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id) values (new.id)
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
