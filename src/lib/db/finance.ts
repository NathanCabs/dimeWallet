import { createClient } from "@/lib/supabase/server";
import { monthRange, currentMonthParam } from "@/lib/money";
import { dueThisMonthItems, dueThisMonthTotalCents } from "@/lib/payables";
import { isCreditAccount, normalizeAccount } from "@/lib/accounts";
import {
  statementsForCredits,
  type CreditCharge,
  type CreditPayment,
} from "@/lib/credit-statements";
import { parseISO } from "date-fns";
import type {
  Account,
  AccountActivityItem,
  AccountWithBalance,
  ActivityItem,
  Bill,
  Debt,
  DueItem,
  Expense,
  FinanceSummary,
  Income,
  Investment,
  Profile,
} from "@/types/finance";
import {
  DEFAULT_COUNTRY,
  DEFAULT_CURRENCY,
} from "@/lib/countries";

async function requireUser() {
  const supabase = await createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();
  if (error || !user) {
    throw new Error("Unauthorized");
  }
  return { supabase, user };
}

export type DateListFilter = {
  month?: string;
  date?: string;
  accountId?: string;
};

function asDateFilter(
  filter?: string | DateListFilter
): DateListFilter | undefined {
  if (filter == null) return undefined;
  if (typeof filter === "string") return { month: filter };
  return filter;
}

export async function listExpenses(
  filter?: string | DateListFilter
): Promise<Expense[]> {
  const { supabase } = await requireUser();
  const opts = asDateFilter(filter);
  let query = supabase
    .from("expenses")
    .select("*")
    .order("date", { ascending: false });

  if (opts?.accountId) {
    query = query.eq("account_id", opts.accountId);
  }
  if (opts?.date) {
    query = query.eq("date", opts.date);
  } else if (opts?.month) {
    const { start, end } = monthRange(opts.month);
    query = query.gte("date", start).lte("date", end);
  }

  const { data, error } = await query;
  if (error) throw new Error(error.message);
  return ((data ?? []) as Expense[]).map((row) => ({
    ...row,
    bill_id: row.bill_id ?? null,
  }));
}

export async function listIncome(
  filter?: string | DateListFilter
): Promise<Income[]> {
  const { supabase } = await requireUser();
  const opts = asDateFilter(filter);
  let query = supabase
    .from("income")
    .select("*")
    .order("date", { ascending: false });

  if (opts?.accountId) {
    query = query.eq("account_id", opts.accountId);
  }
  if (opts?.date) {
    query = query.eq("date", opts.date);
  } else if (opts?.month) {
    const { start, end } = monthRange(opts.month);
    query = query.gte("date", start).lte("date", end);
  }

  const { data, error } = await query;
  if (error) throw new Error(error.message);
  return (data ?? []) as Income[];
}

export async function listInvestments(): Promise<Investment[]> {
  const { supabase } = await requireUser();
  const { data, error } = await supabase
    .from("investments")
    .select("*")
    .order("created_at", { ascending: false });
  if (error) throw new Error(error.message);
  return (data ?? []) as Investment[];
}

export async function listDebts(): Promise<Debt[]> {
  const { supabase } = await requireUser();
  const { data, error } = await supabase
    .from("debts")
    .select("*")
    .order("created_at", { ascending: false });
  if (error) throw new Error(error.message);
  return ((data ?? []) as Debt[]).map((row) => ({
    ...row,
    kind: row.kind ?? "loan",
    installments_total: row.installments_total ?? null,
    installments_remaining: row.installments_remaining ?? null,
  }));
}

export async function listBills(): Promise<Bill[]> {
  const { supabase } = await requireUser();
  const { data, error } = await supabase
    .from("bills")
    .select("*")
    .order("due_date", { ascending: true });
  if (error) throw new Error(error.message);
  return ((data ?? []) as Bill[]).map((row) => ({
    ...row,
    kind: row.kind ?? "subscription",
  }));
}

export async function listCreditActivity(): Promise<{
  expenses: CreditCharge[];
  transfers: CreditPayment[];
}> {
  const { supabase } = await requireUser();
  const [expensesRes, transfersRes] = await Promise.all([
    supabase
      .from("expenses")
      .select("id, account_id, amount_cents, date, category, note"),
    supabase
      .from("account_transfers")
      .select(
        "id, from_account_id, to_account_id, amount_cents, date, created_at, note, charge_ids"
      ),
  ]);
  if (expensesRes.error) throw new Error(expensesRes.error.message);
  let transfers: CreditPayment[] = transfersRes.error
    ? []
    : ((transfersRes.data ?? []) as CreditPayment[]);
  if (transfersRes.error) {
    const fallback = await supabase
      .from("account_transfers")
      .select("id, from_account_id, to_account_id, amount_cents, date, created_at, note");
    transfers = fallback.error
      ? []
      : ((fallback.data ?? []) as CreditPayment[]);
  }
  return {
    expenses: (expensesRes.data ?? []) as CreditCharge[],
    transfers: transfers as CreditPayment[],
  };
}

export async function listCreditStatements(accounts: AccountWithBalance[]) {
  const activity = await listCreditActivity().catch(() => ({
    expenses: [] as CreditCharge[],
    transfers: [] as CreditPayment[],
  }));
  return statementsForCredits(
    accounts.filter(isCreditAccount),
    activity.expenses,
    activity.transfers
  );
}

export async function listDueThisMonth(): Promise<DueItem[]> {
  const [bills, debts, accounts, activity] = await Promise.all([
    listBills(),
    listDebts(),
    listAccountsWithBalances(),
    listCreditActivity().catch(() => ({ expenses: [], transfers: [] })),
  ]);
  const statements = statementsForCredits(
    accounts.filter(isCreditAccount),
    activity.expenses,
    activity.transfers
  );
  return dueThisMonthItems(bills, debts, statements);
}

export async function getSummary(month = currentMonthParam()): Promise<FinanceSummary> {
  const { supabase } = await requireUser();
  const { start, end } = monthRange(month);

  const [expensesRes, incomeRes, investmentsRes, debtsRes, billsRes, accounts, activity] =
    await Promise.all([
      supabase.from("expenses").select("amount_cents, date"),
      supabase.from("income").select("amount_cents, date"),
      supabase.from("investments").select("value_cents"),
      supabase.from("debts").select("balance_cents, min_payment_cents, due_day"),
      supabase.from("bills").select("amount_cents, due_date, is_paid"),
      listAccountsWithBalances().catch(() => [] as AccountWithBalance[]),
      listCreditActivity().catch(() => ({ expenses: [], transfers: [] })),
    ]);

  if (expensesRes.error) throw new Error(expensesRes.error.message);
  if (incomeRes.error) throw new Error(incomeRes.error.message);
  if (investmentsRes.error) throw new Error(investmentsRes.error.message);
  if (debtsRes.error) throw new Error(debtsRes.error.message);
  if (billsRes.error) throw new Error(billsRes.error.message);

  const expenses = expensesRes.data ?? [];
  const income = incomeRes.data ?? [];

  const totalExpenseCents = expenses.reduce((s, e) => s + e.amount_cents, 0);
  const totalIncomeCents = income.reduce((s, e) => s + e.amount_cents, 0);
  const monthExpenseCents = expenses
    .filter((e) => e.date >= start && e.date <= end)
    .reduce((s, e) => s + e.amount_cents, 0);
  const monthIncomeCents = income
    .filter((e) => e.date >= start && e.date <= end)
    .reduce((s, e) => s + e.amount_cents, 0);

  const credits = accounts.filter(isCreditAccount);
  const cash = accounts.filter((account) => !isCreditAccount(account));
  const statements = statementsForCredits(
    credits,
    activity.expenses,
    activity.transfers
  );

  return {
    totalIncomeCents,
    totalExpenseCents,
    cashFlowCents: totalIncomeCents - totalExpenseCents,
    totalInvestmentsCents: (investmentsRes.data ?? []).reduce(
      (s, e) => s + e.value_cents,
      0
    ),
    totalDebtsCents: (debtsRes.data ?? []).reduce(
      (s, e) => s + e.balance_cents,
      0
    ),
    totalCreditOwedCents: credits.reduce((s, e) => s + e.owed_cents, 0),
    totalCashCents: cash.reduce((s, e) => s + e.balance_cents, 0),
    dueThisMonthCents: dueThisMonthTotalCents(
      billsRes.data ?? [],
      debtsRes.data ?? [],
      statements,
      parseISO(`${month}-01`)
    ),
    monthIncomeCents,
    monthExpenseCents,
  };
}

export async function getRecentActivity(limit = 8): Promise<ActivityItem[]> {
  const [expenses, income, investments, debts, bills] = await Promise.all([
    listExpenses(),
    listIncome(),
    listInvestments(),
    listDebts(),
    listBills(),
  ]);

  const items: ActivityItem[] = [
    ...expenses.map((e) => ({
      id: e.id,
      kind: "expense" as const,
      title: e.category + (e.note ? ` · ${e.note}` : ""),
      amountCents: -e.amount_cents,
      date: e.date,
    })),
    ...income.map((e) => ({
      id: e.id,
      kind: "income" as const,
      title: e.source + (e.note ? ` · ${e.note}` : ""),
      amountCents: e.amount_cents,
      date: e.date,
    })),
    ...investments.map((e) => ({
      id: e.id,
      kind: "investment" as const,
      title: e.name,
      amountCents: e.value_cents,
      date: e.created_at.slice(0, 10),
    })),
    ...debts.map((e) => ({
      id: e.id,
      kind: "debt" as const,
      title: e.name,
      amountCents: -e.balance_cents,
      date: e.created_at.slice(0, 10),
    })),
    ...bills.map((e) => ({
      id: e.id,
      kind: "bill" as const,
      title: e.name,
      amountCents: -e.amount_cents,
      date: e.due_date,
    })),
  ];

  return items
    .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0))
    .slice(0, limit);
}

export async function hasAnyData(): Promise<boolean> {
  const { supabase } = await requireUser();
  const tables = [
    "expenses",
    "income",
    "investments",
    "debts",
    "bills",
    "accounts",
    "account_transfers",
  ] as const;
  for (const table of tables) {
    const { count, error } = await supabase
      .from(table)
      .select("id", { count: "exact", head: true });
    if (error) {
      if (table === "accounts" || table === "account_transfers") continue;
      throw new Error(error.message);
    }
    if ((count ?? 0) > 0) return true;
  }
  return false;
}

export async function getProfile(): Promise<Profile> {
  const { supabase, user } = await requireUser();
  const { data, error } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (data) return data as Profile;

  const { data: created, error: insertError } = await supabase
    .from("profiles")
    .insert({
      id: user.id,
      country: DEFAULT_COUNTRY,
      currency: DEFAULT_CURRENCY,
    })
    .select("*")
    .single();
  if (insertError) throw new Error(insertError.message);
  return created as Profile;
}

export async function listAccounts(): Promise<Account[]> {
  const { supabase } = await requireUser();
  const { data, error } = await supabase
    .from("accounts")
    .select("*")
    .order("created_at", { ascending: true });
  if (error) throw new Error(error.message);
  return ((data ?? []) as Account[]).map(normalizeAccount);
}

export async function listAccountsWithBalances(): Promise<AccountWithBalance[]> {
  const { supabase } = await requireUser();
  const [accounts, expensesRes, incomeRes, transfersRes] = await Promise.all([
    listAccounts(),
    supabase.from("expenses").select("account_id, amount_cents"),
    supabase.from("income").select("account_id, amount_cents"),
    supabase
      .from("account_transfers")
      .select("from_account_id, to_account_id, amount_cents"),
  ]);

  if (expensesRes.error) throw new Error(expensesRes.error.message);
  if (incomeRes.error) throw new Error(incomeRes.error.message);
  const transfers = transfersRes.error ? [] : (transfersRes.data ?? []);

  const spent = new Map<string, number>();
  for (const row of expensesRes.data ?? []) {
    if (!row.account_id) continue;
    spent.set(row.account_id, (spent.get(row.account_id) ?? 0) + row.amount_cents);
  }
  const earned = new Map<string, number>();
  for (const row of incomeRes.data ?? []) {
    if (!row.account_id) continue;
    earned.set(row.account_id, (earned.get(row.account_id) ?? 0) + row.amount_cents);
  }
  const sent = new Map<string, number>();
  const received = new Map<string, number>();
  for (const row of transfers) {
    sent.set(row.from_account_id, (sent.get(row.from_account_id) ?? 0) + row.amount_cents);
    received.set(row.to_account_id, (received.get(row.to_account_id) ?? 0) + row.amount_cents);
  }

  return accounts.map((account) => {
    if (isCreditAccount(account)) {
      const owed = Math.max(
        0,
        account.starting_balance_cents +
          (spent.get(account.id) ?? 0) +
          (sent.get(account.id) ?? 0) -
          (received.get(account.id) ?? 0)
      );
      const limit = account.credit_limit_cents ?? 0;
      const available = Math.max(0, limit - owed);
      return {
        ...account,
        owed_cents: owed,
        available_cents: available,
        balance_cents: available,
      };
    }

    const balance =
      account.starting_balance_cents +
      (earned.get(account.id) ?? 0) -
      (spent.get(account.id) ?? 0) -
      (sent.get(account.id) ?? 0);
    return {
      ...account,
      owed_cents: 0,
      available_cents: balance,
      balance_cents: balance,
    };
  });
}

export async function getAccountWithBalance(
  id: string
): Promise<AccountWithBalance | null> {
  const accounts = await listAccountsWithBalances();
  return accounts.find((account) => account.id === id) ?? null;
}

export async function listAccountActivity(
  accountId: string
): Promise<AccountActivityItem[]> {
  const { supabase } = await requireUser();
  const [expenses, income, accounts, transfersRes] = await Promise.all([
    listExpenses({ accountId }),
    listIncome({ accountId }),
    listAccounts(),
    supabase
      .from("account_transfers")
      .select("id, from_account_id, to_account_id, amount_cents, date, note")
      .or(`from_account_id.eq.${accountId},to_account_id.eq.${accountId}`),
  ]);

  const nameOf = (id: string | null | undefined) =>
    accounts.find((account) => account.id === id)?.name ?? "Account";

  const items: AccountActivityItem[] = [
    ...expenses.map((item) => ({
      id: item.id,
      kind: "expense" as const,
      title: item.category,
      amount_cents: -item.amount_cents,
      date: item.date,
      note: item.note,
      expense: item,
    })),
    ...income.map((item) => ({
      id: item.id,
      kind: "income" as const,
      title: item.source,
      amount_cents: item.amount_cents,
      date: item.date,
      note: item.note,
      income: item,
    })),
  ];

  const transfers = transfersRes.error ? [] : (transfersRes.data ?? []);
  for (const row of transfers) {
    const outgoing = row.from_account_id === accountId;
    items.push({
      id: row.id,
      kind: outgoing ? "transfer_out" : "transfer_in",
      title: outgoing
        ? `Paid ${nameOf(row.to_account_id)}`
        : `Payment from ${nameOf(row.from_account_id)}`,
      amount_cents: outgoing ? -row.amount_cents : row.amount_cents,
      date: row.date,
      note: row.note ?? null,
    });
  }

  return items.sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
}
