-- Statement day + days until due for credit cards and Pay Later.
-- Run in Supabase SQL Editor after 004_credit_accounts.sql.

alter table public.accounts
  add column if not exists statement_day integer;

alter table public.accounts
  add column if not exists due_offset_days integer;

alter table public.accounts
  drop constraint if exists accounts_statement_day_check;

alter table public.accounts
  add constraint accounts_statement_day_check
  check (statement_day is null or (statement_day >= 1 and statement_day <= 31));

alter table public.accounts
  drop constraint if exists accounts_due_offset_days_check;

alter table public.accounts
  add constraint accounts_due_offset_days_check
  check (due_offset_days is null or due_offset_days >= 0);
