-- Optional: remember which statement charges a payment was meant for.
-- Run in Supabase SQL Editor after 005_credit_statements.sql.

alter table public.account_transfers
  add column if not exists charge_ids text[];
