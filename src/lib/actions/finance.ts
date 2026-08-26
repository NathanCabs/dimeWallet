"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { authSchema } from "@/lib/schemas";
import { dollarsToCents } from "@/lib/money";
import {
  accountSchema,
  billSchema,
  debtSchema,
  expenseSchema,
  incomeSchema,
  investmentSchema,
  profileSchema,
  transferSchema,
  type AccountFormValues,
  type DebtFormValues,
} from "@/lib/schemas";
import { buildSampleData } from "@/lib/seed";
import { isDemoOwner } from "@/lib/demo";
import { getProfile, hasAnyData, listAccountsWithBalances } from "@/lib/db/finance";
import { isCreditAccount } from "@/lib/accounts";
import { revalidateFinance } from "@/lib/revalidate";
import { countryByCode } from "@/lib/countries";

export type ActionResult = { ok: true } | { ok: false; error: string };

function isMissingColumn(message: string, column: string) {
  return message.includes(column) || message.includes("schema cache");
}

async function setBillPaid(
  supabase: Awaited<ReturnType<typeof createClient>>,
  billId: string | null | undefined,
  isPaid: boolean
) {
  if (!billId) return;
  const { error } = await supabase
    .from("bills")
    .update({ is_paid: isPaid, updated_at: new Date().toISOString() })
    .eq("id", billId);
  if (error) throw new Error(error.message);
}

async function requireUserId() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Unauthorized");
  return { supabase, userId: user.id };
}

export async function signInAction(
  _prev: ActionResult | null,
  formData: FormData
): Promise<ActionResult> {
  const parsed = authSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error) return { ok: false, error: error.message };

  redirect("/dashboard");
}

export async function signUpAction(
  _prev: ActionResult | null,
  formData: FormData
): Promise<ActionResult> {
  const parsed = authSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signUp(parsed.data);
  if (error) return { ok: false, error: error.message };

  redirect("/dashboard");
}

export async function signOutAction() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/");
}

function parseExpenseForm(formData: FormData) {
  return expenseSchema.safeParse({
    amount: formData.get("amount"),
    category: formData.get("category"),
    note: formData.get("note") || "",
    date: formData.get("date"),
    account_id: formData.get("account_id") || "",
    bill_id: formData.get("bill_id") || "",
  });
}

async function insertExpense(
  supabase: Awaited<ReturnType<typeof createClient>>,
  row: Record<string, unknown>
) {
  const { error } = await supabase.from("expenses").insert(row);
  if (error && isMissingColumn(error.message, "bill_id") && "bill_id" in row) {
    const { bill_id: _billId, ...withoutBill } = row;
    void _billId;
    return supabase.from("expenses").insert(withoutBill);
  }
  return { error };
}

async function updateExpenseRow(
  supabase: Awaited<ReturnType<typeof createClient>>,
  id: string,
  row: Record<string, unknown>
) {
  const { error } = await supabase.from("expenses").update(row).eq("id", id);
  if (error && isMissingColumn(error.message, "bill_id") && "bill_id" in row) {
    const { bill_id: _billId, ...withoutBill } = row;
    void _billId;
    return supabase.from("expenses").update(withoutBill).eq("id", id);
  }
  return { error };
}

async function linkedBillId(
  supabase: Awaited<ReturnType<typeof createClient>>,
  expenseId: string
) {
  const { data, error } = await supabase
    .from("expenses")
    .select("bill_id")
    .eq("id", expenseId)
    .maybeSingle();
  if (error) return null;
  return (data?.bill_id as string | null | undefined) ?? null;
}

export async function createExpenseAction(
  _prev: ActionResult | null,
  formData: FormData
): Promise<ActionResult> {
  const parsed = parseExpenseForm(formData);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const { supabase, userId } = await requireUserId();
  const billId = parsed.data.bill_id ?? null;
  const { error } = await insertExpense(supabase, {
    user_id: userId,
    amount_cents: dollarsToCents(parsed.data.amount),
    category: parsed.data.category,
    note: parsed.data.note || null,
    date: parsed.data.date,
    account_id: parsed.data.account_id,
    bill_id: billId,
  });
  if (error) return { ok: false, error: error.message };

  try {
    await setBillPaid(supabase, billId, true);
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Could not mark the bill paid",
    };
  }

  revalidateFinance();
  return { ok: true };
}

export async function updateExpenseAction(
  id: string,
  _prev: ActionResult | null,
  formData: FormData
): Promise<ActionResult> {
  const parsed = parseExpenseForm(formData);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const { supabase } = await requireUserId();
  const previousBillId = await linkedBillId(supabase, id);
  const billId = parsed.data.bill_id ?? null;
  const { error } = await updateExpenseRow(supabase, id, {
    amount_cents: dollarsToCents(parsed.data.amount),
    category: parsed.data.category,
    note: parsed.data.note || null,
    date: parsed.data.date,
    account_id: parsed.data.account_id,
    bill_id: billId,
    updated_at: new Date().toISOString(),
  });
  if (error) return { ok: false, error: error.message };

  try {
    if (previousBillId && previousBillId !== billId) {
      await setBillPaid(supabase, previousBillId, false);
    }
    await setBillPaid(supabase, billId, true);
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Could not update the bill",
    };
  }

  revalidateFinance();
  return { ok: true };
}

export async function deleteExpenseAction(id: string): Promise<ActionResult> {
  const { supabase } = await requireUserId();
  const previousBillId = await linkedBillId(supabase, id);
  const { error } = await supabase.from("expenses").delete().eq("id", id);
  if (error) return { ok: false, error: error.message };
  try {
    await setBillPaid(supabase, previousBillId, false);
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Could not reopen the bill",
    };
  }
  revalidateFinance();
  return { ok: true };
}

export async function createIncomeAction(
  _prev: ActionResult | null,
  formData: FormData
): Promise<ActionResult> {
  const parsed = incomeSchema.safeParse({
    amount: formData.get("amount"),
    source: formData.get("source"),
    note: formData.get("note") || "",
    date: formData.get("date"),
    account_id: formData.get("account_id") || "",
  });
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const { supabase, userId } = await requireUserId();
  const { error } = await supabase.from("income").insert({
    user_id: userId,
    amount_cents: dollarsToCents(parsed.data.amount),
    source: parsed.data.source,
    note: parsed.data.note || null,
    date: parsed.data.date,
    account_id: parsed.data.account_id,
  });
  if (error) return { ok: false, error: error.message };

  revalidateFinance();
  return { ok: true };
}

export async function updateIncomeAction(
  id: string,
  _prev: ActionResult | null,
  formData: FormData
): Promise<ActionResult> {
  const parsed = incomeSchema.safeParse({
    amount: formData.get("amount"),
    source: formData.get("source"),
    note: formData.get("note") || "",
    date: formData.get("date"),
    account_id: formData.get("account_id") || "",
  });
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const { supabase } = await requireUserId();
  const { error } = await supabase
    .from("income")
    .update({
      amount_cents: dollarsToCents(parsed.data.amount),
      source: parsed.data.source,
      note: parsed.data.note || null,
      date: parsed.data.date,
      account_id: parsed.data.account_id,
      updated_at: new Date().toISOString(),
    })
    .eq("id", id);
  if (error) return { ok: false, error: error.message };

  revalidateFinance();
  return { ok: true };
}

export async function deleteIncomeAction(id: string): Promise<ActionResult> {
  const { supabase } = await requireUserId();
  const { error } = await supabase.from("income").delete().eq("id", id);
  if (error) return { ok: false, error: error.message };
  revalidateFinance();
  return { ok: true };
}

export async function createInvestmentAction(
  _prev: ActionResult | null,
  formData: FormData
): Promise<ActionResult> {
  const parsed = investmentSchema.safeParse({
    name: formData.get("name"),
    type: formData.get("type"),
    value: formData.get("value"),
    note: formData.get("note") || "",
  });
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const { supabase, userId } = await requireUserId();
  const { error } = await supabase.from("investments").insert({
    user_id: userId,
    name: parsed.data.name,
    type: parsed.data.type,
    value_cents: dollarsToCents(parsed.data.value),
    note: parsed.data.note || null,
  });
  if (error) return { ok: false, error: error.message };

  revalidateFinance();
  return { ok: true };
}

export async function updateInvestmentAction(
  id: string,
  _prev: ActionResult | null,
  formData: FormData
): Promise<ActionResult> {
  const parsed = investmentSchema.safeParse({
    name: formData.get("name"),
    type: formData.get("type"),
    value: formData.get("value"),
    note: formData.get("note") || "",
  });
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const { supabase } = await requireUserId();
  const { error } = await supabase
    .from("investments")
    .update({
      name: parsed.data.name,
      type: parsed.data.type,
      value_cents: dollarsToCents(parsed.data.value),
      note: parsed.data.note || null,
      updated_at: new Date().toISOString(),
    })
    .eq("id", id);
  if (error) return { ok: false, error: error.message };

  revalidateFinance();
  return { ok: true };
}

export async function deleteInvestmentAction(id: string): Promise<ActionResult> {
  const { supabase } = await requireUserId();
  const { error } = await supabase.from("investments").delete().eq("id", id);
  if (error) return { ok: false, error: error.message };
  revalidateFinance();
  return { ok: true };
}

function parseDebtForm(formData: FormData) {
  return debtSchema.safeParse({
    name: formData.get("name"),
    kind: formData.get("kind"),
    balance: formData.get("balance"),
    interest_rate: formData.get("interest_rate") || "",
    min_payment: formData.get("min_payment") || "",
    due_day: formData.get("due_day") || "",
  });
}

function debtRow(data: DebtFormValues) {
  return {
    name: data.name,
    kind: data.kind,
    balance_cents: dollarsToCents(data.balance),
    interest_rate: data.interest_rate ?? null,
    min_payment_cents:
      data.min_payment === undefined ? null : dollarsToCents(data.min_payment),
    due_day: data.due_day ?? null,
    installments_total: null,
    installments_remaining: null,
  };
}

function parseBillForm(formData: FormData) {
  return billSchema.safeParse({
    name: formData.get("name"),
    kind: formData.get("kind"),
    amount: formData.get("amount"),
    due_date: formData.get("due_date"),
    is_recurring:
      formData.get("is_recurring") === "on" ||
      formData.get("is_recurring") === "true",
    is_paid:
      formData.get("is_paid") === "on" || formData.get("is_paid") === "true",
  });
}

export async function createDebtAction(
  _prev: ActionResult | null,
  formData: FormData
): Promise<ActionResult> {
  const parsed = parseDebtForm(formData);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const { supabase, userId } = await requireUserId();
  const { error } = await supabase.from("debts").insert({
    user_id: userId,
    ...debtRow(parsed.data),
  });
  if (error) return { ok: false, error: error.message };

  revalidateFinance();
  return { ok: true };
}

export async function updateDebtAction(
  id: string,
  _prev: ActionResult | null,
  formData: FormData
): Promise<ActionResult> {
  const parsed = parseDebtForm(formData);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const { supabase } = await requireUserId();
  const { error } = await supabase
    .from("debts")
    .update({
      ...debtRow(parsed.data),
      updated_at: new Date().toISOString(),
    })
    .eq("id", id);
  if (error) return { ok: false, error: error.message };

  revalidateFinance();
  return { ok: true };
}

export async function deleteDebtAction(id: string): Promise<ActionResult> {
  const { supabase } = await requireUserId();
  const { error } = await supabase.from("debts").delete().eq("id", id);
  if (error) return { ok: false, error: error.message };
  revalidateFinance();
  return { ok: true };
}

export async function createBillAction(
  _prev: ActionResult | null,
  formData: FormData
): Promise<ActionResult> {
  const parsed = parseBillForm(formData);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const { supabase, userId } = await requireUserId();
  const { error } = await supabase.from("bills").insert({
    user_id: userId,
    name: parsed.data.name,
    kind: parsed.data.kind,
    amount_cents: dollarsToCents(parsed.data.amount),
    due_date: parsed.data.due_date,
    is_recurring: parsed.data.is_recurring,
    is_paid: parsed.data.is_paid,
  });
  if (error) return { ok: false, error: error.message };

  revalidateFinance();
  return { ok: true };
}

export async function updateBillAction(
  id: string,
  _prev: ActionResult | null,
  formData: FormData
): Promise<ActionResult> {
  const parsed = parseBillForm(formData);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const { supabase } = await requireUserId();
  const { error } = await supabase
    .from("bills")
    .update({
      name: parsed.data.name,
      kind: parsed.data.kind,
      amount_cents: dollarsToCents(parsed.data.amount),
      due_date: parsed.data.due_date,
      is_recurring: parsed.data.is_recurring,
      is_paid: parsed.data.is_paid,
      updated_at: new Date().toISOString(),
    })
    .eq("id", id);
  if (error) return { ok: false, error: error.message };

  revalidateFinance();
  return { ok: true };
}

export async function toggleBillPaidAction(
  id: string,
  isPaid: boolean
): Promise<ActionResult> {
  const { supabase } = await requireUserId();
  const { error } = await supabase
    .from("bills")
    .update({ is_paid: isPaid, updated_at: new Date().toISOString() })
    .eq("id", id);
  if (error) return { ok: false, error: error.message };
  revalidateFinance();
  return { ok: true };
}

export async function deleteBillAction(id: string): Promise<ActionResult> {
  const { supabase } = await requireUserId();
  const { error } = await supabase.from("bills").delete().eq("id", id);
  if (error) return { ok: false, error: error.message };
  revalidateFinance();
  return { ok: true };
}

export async function loadSampleDataAction(): Promise<ActionResult> {
  const { supabase, userId } = await requireUserId();

  if (!isDemoOwner(userId)) {
    return { ok: false, error: "Not allowed" };
  }

  if (await hasAnyData()) {
    return { ok: false, error: "You already have data. Clear it first or keep going." };
  }

  let currency = "PHP";
  try {
    currency = (await getProfile()).currency;
  } catch {
    currency = "PHP";
  }

  const sample = buildSampleData(userId, currency);
  const { data: createdAccounts, error: accountError } = await supabase
    .from("accounts")
    .insert(sample.accounts)
    .select("id, name");
  if (accountError) return { ok: false, error: accountError.message };

  const accountIds = new Map(
    (createdAccounts ?? []).map((a) => [a.name as string, a.id as string])
  );

  const expenses = sample.expenses.map(({ account, ...row }) => ({
    ...row,
    account_id: accountIds.get(account) ?? null,
  }));
  const income = sample.income.map(({ account, ...row }) => ({
    ...row,
    account_id: accountIds.get(account) ?? null,
  }));

  const inserts = await Promise.all([
    supabase.from("expenses").insert(expenses),
    supabase.from("income").insert(income),
    supabase.from("investments").insert(sample.investments),
    supabase.from("debts").insert(sample.debts),
    supabase.from("bills").insert(sample.bills),
  ]);

  const failed = inserts.find((r) => r.error);
  if (failed?.error) return { ok: false, error: failed.error.message };

  revalidateFinance();
  return { ok: true };
}

export async function clearAllDataAction(): Promise<ActionResult> {
  const { supabase, userId } = await requireUserId();
  const tables = [
    "account_transfers",
    "expenses",
    "income",
    "investments",
    "debts",
    "bills",
    "accounts",
  ] as const;

  for (const table of tables) {
    const { error } = await supabase.from(table).delete().eq("user_id", userId);
    if (error) return { ok: false, error: error.message };
  }

  revalidateFinance();
  return { ok: true };
}

export async function updateProfileAction(
  _prev: ActionResult | null,
  formData: FormData
): Promise<ActionResult> {
  const parsed = profileSchema.safeParse({
    country: formData.get("country"),
    currency: formData.get("currency"),
  });
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const country = countryByCode(parsed.data.country);
  if (!country) return { ok: false, error: "Unknown country" };

  const { supabase, userId } = await requireUserId();
  const { error } = await supabase.from("profiles").upsert({
    id: userId,
    country: parsed.data.country,
    currency: parsed.data.currency,
    updated_at: new Date().toISOString(),
  });
  if (error) return { ok: false, error: error.message };

  revalidateFinance();
  return { ok: true };
}

function accountRow(data: AccountFormValues) {
  const credit = data.account_kind !== "cash";
  return {
    name: data.name,
    icon: data.icon,
    color: data.color,
    account_kind: data.account_kind,
    starting_balance_cents: dollarsToCents(data.starting_balance),
    credit_limit_cents: credit ? dollarsToCents(data.credit_limit ?? 0) : null,
    due_day: credit ? data.due_day ?? null : null,
    statement_day: credit ? data.statement_day ?? null : null,
    due_offset_days: credit ? data.due_offset_days ?? null : null,
    min_payment_cents:
      credit && data.min_payment !== undefined
        ? dollarsToCents(data.min_payment)
        : null,
    installments_total:
      data.account_kind === "bnpl" ? data.installments_total ?? null : null,
    installments_remaining:
      data.account_kind === "bnpl" ? data.installments_remaining ?? null : null,
  };
}

function parseAccountForm(formData: FormData) {
  return accountSchema.safeParse({
    name: formData.get("name"),
    icon: formData.get("icon"),
    color: formData.get("color"),
    account_kind: formData.get("account_kind") || "cash",
    starting_balance: formData.get("starting_balance") || "0",
    credit_limit: formData.get("credit_limit") || "",
    due_day: formData.get("due_day") || "",
    statement_day: formData.get("statement_day") || "",
    due_offset_days: formData.get("due_offset_days") || "",
    min_payment: formData.get("min_payment") || "",
    installments_total: formData.get("installments_total") || "",
    installments_remaining: formData.get("installments_remaining") || "",
  });
}

export async function createAccountAction(
  _prev: ActionResult | null,
  formData: FormData
): Promise<ActionResult> {
  const parsed = parseAccountForm(formData);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const { supabase, userId } = await requireUserId();
  const { error } = await supabase.from("accounts").insert({
    user_id: userId,
    ...accountRow(parsed.data),
  });
  if (error) {
    if (
      error.message.includes("statement_day") ||
      error.message.includes("due_offset_days")
    ) {
      return {
        ok: false,
        error: "Statement columns are not ready. Run 005_credit_statements.sql.",
      };
    }
    return { ok: false, error: error.message };
  }

  revalidateFinance();
  return { ok: true };
}

export async function updateAccountAction(
  id: string,
  _prev: ActionResult | null,
  formData: FormData
): Promise<ActionResult> {
  const parsed = parseAccountForm(formData);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const { supabase } = await requireUserId();
  const { error } = await supabase
    .from("accounts")
    .update({
      ...accountRow(parsed.data),
      updated_at: new Date().toISOString(),
    })
    .eq("id", id);
  if (error) {
    if (
      error.message.includes("statement_day") ||
      error.message.includes("due_offset_days")
    ) {
      return {
        ok: false,
        error: "Statement columns are not ready. Run 005_credit_statements.sql.",
      };
    }
    return { ok: false, error: error.message };
  }

  revalidateFinance();
  return { ok: true };
}

export async function deleteAccountAction(id: string): Promise<ActionResult> {
  const { supabase } = await requireUserId();
  const { error: transferError } = await supabase
    .from("account_transfers")
    .delete()
    .or(`from_account_id.eq.${id},to_account_id.eq.${id}`);
  if (transferError && !transferError.message.includes("schema cache")) {
    return { ok: false, error: transferError.message };
  }
  const { error } = await supabase.from("accounts").delete().eq("id", id);
  if (error) return { ok: false, error: error.message };
  revalidateFinance();
  return { ok: true };
}

export async function createTransferAction(
  _prev: ActionResult | null,
  formData: FormData
): Promise<ActionResult> {
  const parsed = transferSchema.safeParse({
    from_account_id: formData.get("from_account_id"),
    to_account_id: formData.get("to_account_id"),
    amount: formData.get("amount"),
    date: formData.get("date"),
    note: formData.get("note") || "",
  });
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const { supabase, userId } = await requireUserId();
  let accounts;
  try {
    accounts = await listAccountsWithBalances();
  } catch {
    return { ok: false, error: "Credit tables are not ready. Run 004_credit_accounts.sql." };
  }

  const from = accounts.find((account) => account.id === parsed.data.from_account_id);
  const to = accounts.find((account) => account.id === parsed.data.to_account_id);
  if (!from) {
    return { ok: false, error: "Pick an account to pay from." };
  }
  if (!to || !isCreditAccount(to)) {
    return { ok: false, error: "Pay toward a credit card or Pay Later account." };
  }
  if (from.id === to.id) {
    return { ok: false, error: "Pick a different account to pay from." };
  }

  const amountCents = dollarsToCents(parsed.data.amount);
  if (amountCents > to.owed_cents) {
    return { ok: false, error: "That is more than what this line still owes." };
  }
  if (isCreditAccount(from) && amountCents > from.available_cents) {
    return { ok: false, error: `Not enough credit on ${from.name}.` };
  }

  const chargeIds = String(formData.get("charge_ids") ?? "")
    .split(",")
    .map((id) => id.trim())
    .filter(Boolean);

  const row = {
    user_id: userId,
    from_account_id: from.id,
    to_account_id: to.id,
    amount_cents: amountCents,
    date: parsed.data.date,
    note: parsed.data.note || null,
    charge_ids: chargeIds.length > 0 ? chargeIds : null,
  };

  const { error } = await supabase.from("account_transfers").insert(row);
  if (error) {
    if (
      error.message.includes("charge_ids") ||
      error.message.includes("schema cache")
    ) {
      const { charge_ids: _chargeIds, ...withoutIds } = row;
      void _chargeIds;
      const retry = await supabase.from("account_transfers").insert(withoutIds);
      if (retry.error) return { ok: false, error: retry.error.message };
    } else {
      return { ok: false, error: error.message };
    }
  }

  if (
    to.account_kind === "bnpl" &&
    to.installments_remaining != null &&
    to.installments_remaining > 0
  ) {
    await supabase
      .from("accounts")
      .update({
        installments_remaining: to.installments_remaining - 1,
        updated_at: new Date().toISOString(),
      })
      .eq("id", to.id);
  }

  revalidateFinance();
  return { ok: true };
}
