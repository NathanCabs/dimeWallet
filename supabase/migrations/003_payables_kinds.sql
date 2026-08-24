-- Payables kinds: keep bills and debts as separate tables,
-- but label what each row is (subscription vs BNPL vs loan).
-- Run in Supabase SQL Editor after 001_init.sql and 002_wallets_profiles.sql.

alter table public.debts
  add column if not exists kind text not null default 'loan';

alter table public.debts
  drop constraint if exists debts_kind_check;

alter table public.debts
  add constraint debts_kind_check
  check (kind in ('credit_card', 'bnpl', 'loan', 'personal'));

alter table public.debts
  add column if not exists installments_total integer;

alter table public.debts
  add column if not exists installments_remaining integer;

alter table public.debts
  drop constraint if exists debts_installments_total_check;

alter table public.debts
  add constraint debts_installments_total_check
  check (installments_total is null or installments_total >= 1);

alter table public.debts
  drop constraint if exists debts_installments_remaining_check;

alter table public.debts
  add constraint debts_installments_remaining_check
  check (installments_remaining is null or installments_remaining >= 0);

alter table public.debts
  drop constraint if exists debts_installments_pair_check;

alter table public.debts
  add constraint debts_installments_pair_check
  check (
    installments_total is null
    or installments_remaining is null
    or installments_remaining <= installments_total
  );

alter table public.bills
  add column if not exists kind text not null default 'subscription';

alter table public.bills
  drop constraint if exists bills_kind_check;

alter table public.bills
  add constraint bills_kind_check
  check (kind in ('subscription', 'utility', 'rent', 'one_off'));
