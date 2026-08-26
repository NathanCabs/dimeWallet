-- Link an expense to a payable bill so paying from Expenses can mark the bill paid.
-- Run in Supabase SQL Editor after 001–006.

alter table public.expenses
  add column if not exists bill_id uuid references public.bills (id) on delete set null;

create index if not exists expenses_bill_idx on public.expenses (bill_id);
