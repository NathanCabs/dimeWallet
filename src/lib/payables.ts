import { endOfMonth, format, setDate, startOfMonth, subMonths } from "date-fns";
import type {
  Bill,
  CreditStatement,
  Debt,
  DueItem,
} from "@/types/finance";

export function dueDateThisMonth(dueDay: number, from = new Date()): string {
  const start = startOfMonth(from);
  const lastDay = endOfMonth(from).getDate();
  const day = Math.min(Math.max(dueDay, 1), lastDay);
  return format(setDate(start, day), "yyyy-MM-dd");
}

export function debtPaymentCents(debt: Pick<Debt, "min_payment_cents" | "balance_cents">) {
  return debt.min_payment_cents ?? debt.balance_cents;
}

function creditDueItem(statement: CreditStatement): DueItem {
  return {
    source: "credit",
    dueDate: statement.due_date,
    amountCents: statement.remaining_cents,
    account: statement.account,
    statement,
  };
}

export function dueThisMonthItems(
  bills: Bill[],
  debts: Debt[],
  statements: CreditStatement[] = [],
  from = new Date()
): DueItem[] {
  const monthEnd = format(endOfMonth(from), "yyyy-MM-dd");
  const items: DueItem[] = [];

  for (const bill of bills) {
    if (bill.is_paid) continue;
    if (bill.due_date <= monthEnd) {
      items.push({
        source: "bill",
        dueDate: bill.due_date,
        amountCents: bill.amount_cents,
        bill,
      });
    }
  }

  for (const debt of debts) {
    if (debt.due_day == null) continue;
    items.push({
      source: "debt",
      dueDate: dueDateThisMonth(debt.due_day, from),
      amountCents: debtPaymentCents(debt),
      debt,
    });
  }

  for (const statement of statements) {
    if (statement.remaining_cents <= 0) continue;
    if (statement.due_date > monthEnd) continue;
    items.push(creditDueItem(statement));
  }

  return items.sort((a, b) => a.dueDate.localeCompare(b.dueDate));
}

export function dueThisMonthTotalCents(
  bills: Pick<Bill, "amount_cents" | "due_date" | "is_paid">[],
  debts: Pick<Debt, "balance_cents" | "min_payment_cents" | "due_day">[],
  statements: Pick<CreditStatement, "remaining_cents" | "due_date">[] = [],
  from = new Date()
) {
  const monthEnd = format(endOfMonth(from), "yyyy-MM-dd");
  let total = 0;

  for (const bill of bills) {
    if (bill.is_paid) continue;
    if (bill.due_date <= monthEnd) total += bill.amount_cents;
  }

  for (const debt of debts) {
    if (debt.due_day == null) continue;
    total += debtPaymentCents(debt);
  }

  for (const statement of statements) {
    if (statement.remaining_cents <= 0) continue;
    if (statement.due_date > monthEnd) continue;
    total += statement.remaining_cents;
  }

  return total;
}

function sortDueItems(items: DueItem[]) {
  return [...items].sort((a, b) => a.dueDate.localeCompare(b.dueDate));
}

export function groupPayables(
  bills: Bill[],
  debts: Debt[],
  statements: CreditStatement[] = [],
  from = new Date()
) {
  const today = format(from, "yyyy-MM-dd");
  const monthEnd = format(endOfMonth(from), "yyyy-MM-dd");
  const paidCutoff = format(subMonths(from, 6), "yyyy-MM-dd");

  const unpaidBills: DueItem[] = bills
    .filter((bill) => !bill.is_paid)
    .map((bill) => ({
      source: "bill" as const,
      dueDate: bill.due_date,
      amountCents: bill.amount_cents,
      bill,
    }));

  const unpaidStatements = statements
    .filter((statement) => statement.remaining_cents > 0)
    .map(creditDueItem);

  const debtItems = dueThisMonthItems([], debts, [], from);
  const otherItems = [...debtItems, ...unpaidStatements];

  const overdue = sortDueItems([
    ...unpaidBills.filter((item) => item.dueDate < today),
    ...otherItems.filter((item) => item.dueDate < today),
  ]);
  const upcoming = sortDueItems([
    ...unpaidBills.filter(
      (item) => item.dueDate >= today && item.dueDate <= monthEnd
    ),
    ...otherItems.filter(
      (item) => item.dueDate >= today && item.dueDate <= monthEnd
    ),
  ]);
  const later = sortDueItems([
    ...unpaidBills.filter((item) => item.dueDate > monthEnd),
    ...otherItems.filter((item) => item.dueDate > monthEnd),
  ]);

  const paidBills: DueItem[] = bills
    .filter((bill) => bill.is_paid)
    .map((bill) => ({
      source: "bill" as const,
      dueDate: bill.due_date,
      amountCents: bill.amount_cents,
      bill,
    }));
  const paidStatements = statements
    .filter(
      (statement) =>
        statement.status === "paid" &&
        statement.billed_cents > 0 &&
        statement.due_date >= paidCutoff
    )
    .map((statement) => ({
      ...creditDueItem(statement),
      amountCents: statement.billed_cents,
    }));
  const paid = sortDueItems([...paidBills, ...paidStatements]);

  const dueTotalCents = [...overdue, ...upcoming].reduce(
    (sum, item) => sum + item.amountCents,
    0
  );

  return { overdue, upcoming, later, paid, dueTotalCents };
}
