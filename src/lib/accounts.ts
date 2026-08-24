import type { Account, AccountKind, AccountWithBalance } from "@/types/finance";

export function isCreditKind(kind: AccountKind | string | null | undefined) {
  return kind === "credit_card" || kind === "bnpl";
}

export function isCreditAccount(account: Pick<Account, "account_kind">) {
  return isCreditKind(account.account_kind);
}

export function creditPaymentCents(
  account: Pick<AccountWithBalance, "min_payment_cents" | "owed_cents">
) {
  if (account.owed_cents <= 0) return 0;
  return account.min_payment_cents ?? account.owed_cents;
}

export function normalizeAccount(row: Account): Account {
  const kind = (row.account_kind ?? "cash") as AccountKind;
  return {
    ...row,
    account_kind: kind,
    credit_limit_cents: row.credit_limit_cents ?? null,
    due_day: row.due_day ?? null,
    statement_day: row.statement_day ?? null,
    due_offset_days: row.due_offset_days ?? null,
    min_payment_cents: row.min_payment_cents ?? null,
    installments_total: row.installments_total ?? null,
    installments_remaining: row.installments_remaining ?? null,
  };
}
