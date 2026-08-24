-- Credit cards and BNPL as wallet credit lines (limit / owed / available).
-- Run in Supabase SQL Editor after 001–003.

alter table public.accounts
  add column if not exists account_kind text not null default 'cash';

alter table public.accounts
  drop constraint if exists accounts_kind_check;

alter table public.accounts
  add constraint accounts_kind_check
  check (account_kind in ('cash', 'credit_card', 'bnpl'));

alter table public.accounts
  add column if not exists credit_limit_cents integer;

alter table public.accounts
  add column if not exists due_day integer;

alter table public.accounts
  add column if not exists min_payment_cents integer;

alter table public.accounts
  add column if not exists installments_total integer;

alter table public.accounts
  add column if not exists installments_remaining integer;

alter table public.accounts
  drop constraint if exists accounts_credit_limit_check;

alter table public.accounts
  add constraint accounts_credit_limit_check
  check (
    (account_kind = 'cash' and credit_limit_cents is null)
    or (account_kind <> 'cash' and credit_limit_cents is not null and credit_limit_cents >= 0)
  );

alter table public.accounts
  drop constraint if exists accounts_due_day_check;

alter table public.accounts
  add constraint accounts_due_day_check
  check (due_day is null or (due_day >= 1 and due_day <= 31));

alter table public.accounts
  drop constraint if exists accounts_min_payment_check;

alter table public.accounts
  add constraint accounts_min_payment_check
  check (min_payment_cents is null or min_payment_cents >= 0);

alter table public.accounts
  drop constraint if exists accounts_installments_total_check;

alter table public.accounts
  add constraint accounts_installments_total_check
  check (installments_total is null or installments_total >= 1);

alter table public.accounts
  drop constraint if exists accounts_installments_remaining_check;

alter table public.accounts
  add constraint accounts_installments_remaining_check
  check (installments_remaining is null or installments_remaining >= 0);

alter table public.accounts
  drop constraint if exists accounts_installments_pair_check;

alter table public.accounts
  add constraint accounts_installments_pair_check
  check (
    installments_total is null
    or installments_remaining is null
    or installments_remaining <= installments_total
  );

-- Existing "Credit card" wallets used starting balance as a fake limit.
update public.accounts
set
  account_kind = 'credit_card',
  credit_limit_cents = greatest(starting_balance_cents, 0),
  starting_balance_cents = 0
where icon = 'card'
  and account_kind = 'cash';

-- Move Payables credit-card / BNPL rows onto wallet credit accounts.
insert into public.accounts (
  user_id,
  name,
  icon,
  color,
  starting_balance_cents,
  account_kind,
  credit_limit_cents,
  due_day,
  min_payment_cents,
  installments_total,
  installments_remaining
)
select
  d.user_id,
  d.name,
  'card',
  case when d.kind = 'bnpl' then '#0891b2' else '#7c3aed' end,
  d.balance_cents,
  d.kind,
  greatest(d.balance_cents, 0),
  d.due_day,
  d.min_payment_cents,
  d.installments_total,
  d.installments_remaining
from public.debts d
where d.kind in ('credit_card', 'bnpl')
  and not exists (
    select 1
    from public.accounts a
    where a.user_id = d.user_id
      and lower(a.name) = lower(d.name)
  );

delete from public.debts
where kind in ('credit_card', 'bnpl');

alter table public.debts
  drop constraint if exists debts_kind_check;

alter table public.debts
  add constraint debts_kind_check
  check (kind in ('loan', 'personal'));

create table if not exists public.account_transfers (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  from_account_id uuid not null references public.accounts (id) on delete restrict,
  to_account_id uuid not null references public.accounts (id) on delete restrict,
  amount_cents integer not null check (amount_cents > 0),
  date date not null,
  note text,
  created_at timestamptz not null default now(),
  check (from_account_id <> to_account_id)
);

create index if not exists account_transfers_user_idx
  on public.account_transfers (user_id, date desc);
create index if not exists account_transfers_from_idx
  on public.account_transfers (from_account_id);
create index if not exists account_transfers_to_idx
  on public.account_transfers (to_account_id);

alter table public.account_transfers enable row level security;

drop policy if exists "transfers_select_own" on public.account_transfers;
drop policy if exists "transfers_insert_own" on public.account_transfers;
drop policy if exists "transfers_delete_own" on public.account_transfers;

create policy "transfers_select_own" on public.account_transfers
  for select using (auth.uid() = user_id);
create policy "transfers_insert_own" on public.account_transfers
  for insert with check (auth.uid() = user_id);
create policy "transfers_delete_own" on public.account_transfers
  for delete using (auth.uid() = user_id);
