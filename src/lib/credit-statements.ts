import { addDays, addMonths, endOfMonth, format, parseISO, startOfMonth } from "date-fns";
import type {
  Account,
  AccountWithBalance,
  CreditStatement,
  CreditStatementCharge,
  Expense,
} from "@/types/finance";

export type CycleConfig = {
  statementDay: number;
  dueOffsetDays: number;
};

export type CreditCharge = Pick<
  Expense,
  "id" | "account_id" | "amount_cents" | "date" | "category" | "note"
>;

export type CreditPayment = {
  id?: string;
  from_account_id?: string | null;
  to_account_id: string;
  amount_cents: number;
  date?: string;
  created_at?: string;
  note?: string | null;
  charge_ids?: string[] | null;
};

type DraftCharge = Omit<CreditStatementCharge, "paid_cents" | "remaining_cents">;

type PeriodBucket = {
  period_start: string;
  period_end: string;
  due_date: string;
  billed_cents: number;
  charges: DraftCharge[];
};

export function cycleConfigForAccount(
  account: Pick<Account, "statement_day" | "due_offset_days" | "due_day">
): CycleConfig | null {
  if (account.statement_day != null) {
    return {
      statementDay: account.statement_day,
      dueOffsetDays: account.due_offset_days ?? 0,
    };
  }
  if (account.due_day != null) {
    return {
      statementDay: account.due_day,
      dueOffsetDays: account.due_offset_days ?? 0,
    };
  }
  return null;
}

function ymd(date: Date) {
  return format(date, "yyyy-MM-dd");
}

function statementDateForMonth(base: Date, statementDay: number) {
  const monthStart = startOfMonth(base);
  const last = endOfMonth(monthStart).getDate();
  const day = Math.min(Math.max(statementDay, 1), last);
  return ymd(new Date(monthStart.getFullYear(), monthStart.getMonth(), day));
}

export function periodForDate(dateStr: string, statementDay: number) {
  const date = parseISO(dateStr);
  const thisMonthEnd = statementDateForMonth(date, statementDay);
  const periodEnd =
    dateStr <= thisMonthEnd
      ? thisMonthEnd
      : statementDateForMonth(addMonths(startOfMonth(date), 1), statementDay);
  const endDate = parseISO(periodEnd);
  const prevEnd = statementDateForMonth(addMonths(startOfMonth(endDate), -1), statementDay);
  const periodStart = ymd(addDays(parseISO(prevEnd), 1));
  return { start: periodStart, end: periodEnd };
}

export function dueDateForPeriod(periodEnd: string, dueOffsetDays: number) {
  return ymd(addDays(parseISO(periodEnd), dueOffsetDays));
}

function toMutableCharge(charge: DraftCharge): CreditStatementCharge {
  return {
    ...charge,
    paid_cents: 0,
    remaining_cents: charge.amount_cents,
  };
}

function applyToCharges(
  charges: CreditStatementCharge[],
  amount: number,
  take: (charge: CreditStatementCharge) => boolean
) {
  let left = amount;
  for (const charge of charges) {
    if (left <= 0) break;
    if (!take(charge) || charge.remaining_cents <= 0) continue;
    const used = Math.min(left, charge.remaining_cents);
    charge.remaining_cents -= used;
    charge.paid_cents += used;
    left -= used;
  }
  return left;
}

function applyPayment(
  cycles: { charges: CreditStatementCharge[] }[],
  amount: number,
  preferredIds: string[]
) {
  let left = amount;
  const preferred = new Set(preferredIds.filter(Boolean));
  if (preferred.size > 0) {
    for (const cycle of cycles) {
      left = applyToCharges(cycle.charges, left, (charge) => preferred.has(charge.id));
      if (left <= 0) return;
    }
  }
  for (const cycle of cycles) {
    left = applyToCharges(cycle.charges, left, () => true);
    if (left <= 0) return;
  }
}

function emptyBucket(period: { start: string; end: string }, dueOffsetDays: number): PeriodBucket {
  return {
    period_start: period.start,
    period_end: period.end,
    due_date: dueDateForPeriod(period.end, dueOffsetDays),
    billed_cents: 0,
    charges: [],
  };
}

function sortPayments(payments: CreditPayment[]) {
  return [...payments].sort((a, b) => {
    const byDate = (a.date ?? "").localeCompare(b.date ?? "");
    if (byDate !== 0) return byDate;
    return (a.created_at ?? "").localeCompare(b.created_at ?? "");
  });
}

export function creditStatementsForAccount(
  account: AccountWithBalance,
  expenses: CreditCharge[],
  payments: CreditPayment[],
  from = new Date(),
  accountNames: Map<string, string> = new Map()
): CreditStatement[] {
  const config = cycleConfigForAccount(account);
  if (!config) return [];
  const { statementDay, dueOffsetDays } = config;

  const today = ymd(from);
  const buckets = new Map<string, PeriodBucket>();

  function bucketForDate(dateStr: string) {
    const period = periodForDate(dateStr, statementDay);
    let bucket = buckets.get(period.end);
    if (!bucket) {
      bucket = emptyBucket(period, dueOffsetDays);
      buckets.set(period.end, bucket);
    }
    return bucket;
  }

  for (const expense of expenses) {
    if (expense.account_id !== account.id) continue;
    const bucket = bucketForDate(expense.date);
    bucket.billed_cents += expense.amount_cents;
    bucket.charges.push({
      id: expense.id,
      date: expense.date,
      category: expense.category,
      note: expense.note,
      amount_cents: expense.amount_cents,
    });
  }

  for (const payment of payments) {
    if (payment.from_account_id !== account.id) continue;
    const date = payment.date ?? payment.created_at?.slice(0, 10);
    if (!date) continue;
    const toName = accountNames.get(payment.to_account_id) ?? "another line";
    const bucket = bucketForDate(date);
    bucket.billed_cents += payment.amount_cents;
    bucket.charges.push({
      id: payment.id
        ? `xfer-${payment.id}`
        : `xfer-${account.id}-${payment.to_account_id}-${date}-${payment.amount_cents}`,
      date,
      category: toName,
      note: payment.note ?? `Paid ${toName}`,
      amount_cents: payment.amount_cents,
    });
  }

  if (account.starting_balance_cents > 0) {
    const oldest = [...buckets.values()].sort((a, b) =>
      a.period_end.localeCompare(b.period_end)
    )[0];
    const target = oldest ?? bucketForDate(today);
    target.billed_cents += account.starting_balance_cents;
    target.charges.unshift({
      id: `${account.id}-opening`,
      date: target.period_start,
      category: "Opening balance",
      note: null,
      amount_cents: account.starting_balance_cents,
    });
  }

  const openPeriod = periodForDate(today, statementDay);
  if (!buckets.has(openPeriod.end) && account.owed_cents > 0 && buckets.size === 0) {
    buckets.set(openPeriod.end, emptyBucket(openPeriod, dueOffsetDays));
  }

  const ordered = [...buckets.values()]
    .filter((bucket) => bucket.billed_cents > 0)
    .sort((a, b) => a.period_end.localeCompare(b.period_end))
    .map((bucket) => ({
      period_start: bucket.period_start,
      period_end: bucket.period_end,
      due_date: bucket.due_date,
      billed_cents: bucket.billed_cents,
      charges: [...bucket.charges]
        .sort((a, b) => a.date.localeCompare(b.date))
        .map(toMutableCharge),
    }));

  const accountPayments = sortPayments(
    payments.filter((payment) => payment.to_account_id === account.id)
  );
  for (const payment of accountPayments) {
    applyPayment(ordered, payment.amount_cents, payment.charge_ids ?? []);
  }

  return ordered.map((bucket) => {
    const paid_cents = bucket.charges.reduce((sum, charge) => sum + charge.paid_cents, 0);
    const remaining_cents = bucket.charges.reduce(
      (sum, charge) => sum + charge.remaining_cents,
      0
    );
    const billed = bucket.period_end < today;
    const status = remaining_cents <= 0 ? "paid" : billed ? "billed" : "open";
    return {
      account,
      period_start: bucket.period_start,
      period_end: bucket.period_end,
      due_date: bucket.due_date,
      billed_cents: bucket.billed_cents,
      paid_cents,
      remaining_cents,
      status,
      charges: bucket.charges,
    };
  });
}

export function statementsForCredits(
  accounts: AccountWithBalance[],
  expenses: CreditCharge[],
  payments: CreditPayment[],
  from = new Date()
) {
  const names = new Map(accounts.map((account) => [account.id, account.name]));
  return accounts.flatMap((account) =>
    creditStatementsForAccount(account, expenses, payments, from, names)
  );
}

export function nextUnpaidStatement(statements: CreditStatement[]) {
  return statements.find((statement) => statement.remaining_cents > 0);
}

export function statementsByAccount(statements: CreditStatement[]) {
  const map = new Map<string, CreditStatement[]>();
  for (const statement of statements) {
    const list = map.get(statement.account.id) ?? [];
    list.push(statement);
    map.set(statement.account.id, list);
  }
  return map;
}
