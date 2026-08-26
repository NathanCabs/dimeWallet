export const EXPENSE_CATEGORIES = [
  "Food",
  "Transport",
  "Housing",
  "Utilities",
  "Entertainment",
  "Other",
] as const;

export const INCOME_SOURCES = ["Salary", "Freelance", "Other"] as const;

export const INVESTMENT_TYPES = ["Stock", "Crypto", "Fund", "Other"] as const;

export const DEBT_KINDS = ["loan", "personal"] as const;
export const BILL_KINDS = ["subscription", "utility", "rent", "one_off"] as const;
export const ACCOUNT_KINDS = ["cash", "credit_card", "bnpl"] as const;

export const DEBT_KIND_LABELS: Record<DebtKind, string> = {
  loan: "Loan",
  personal: "Personal",
};

export const BILL_KIND_LABELS: Record<BillKind, string> = {
  subscription: "Subscription",
  utility: "Utility",
  rent: "Rent",
  one_off: "One-time",
};

export const ACCOUNT_KIND_LABELS: Record<AccountKind, string> = {
  cash: "Cash",
  credit_card: "Credit card",
  bnpl: "Pay later",
};

export const DEBT_KIND_OPTIONS = DEBT_KINDS.map((value) => ({
  value,
  label: DEBT_KIND_LABELS[value],
}));

export const BILL_KIND_OPTIONS = BILL_KINDS.map((value) => ({
  value,
  label: BILL_KIND_LABELS[value],
}));

export const ACCOUNT_KIND_OPTIONS = ACCOUNT_KINDS.map((value) => ({
  value,
  label: ACCOUNT_KIND_LABELS[value],
}));

export type ExpenseCategory = string;
export type IncomeSource = string;
export type InvestmentType = string;
export type DebtKind = (typeof DEBT_KINDS)[number];
export type BillKind = (typeof BILL_KINDS)[number];
export type AccountKind = (typeof ACCOUNT_KINDS)[number];

export type Profile = {
  id: string;
  country: string;
  currency: string;
  created_at: string;
  updated_at: string;
};

export type Account = {
  id: string;
  user_id: string;
  name: string;
  icon: string;
  color: string;
  starting_balance_cents: number;
  account_kind: AccountKind;
  credit_limit_cents: number | null;
  due_day: number | null;
  statement_day: number | null;
  due_offset_days: number | null;
  min_payment_cents: number | null;
  installments_total: number | null;
  installments_remaining: number | null;
  created_at: string;
  updated_at: string;
};

export type AccountWithBalance = Account & {
  balance_cents: number;
  owed_cents: number;
  available_cents: number;
};

export type Expense = {
  id: string;
  user_id: string;
  amount_cents: number;
  category: ExpenseCategory;
  note: string | null;
  date: string;
  account_id: string | null;
  bill_id: string | null;
  created_at: string;
  updated_at: string;
};

export type Income = {
  id: string;
  user_id: string;
  amount_cents: number;
  source: IncomeSource;
  note: string | null;
  date: string;
  account_id: string | null;
  created_at: string;
  updated_at: string;
};

export type AccountActivityKind =
  | "expense"
  | "income"
  | "transfer_out"
  | "transfer_in";

export type AccountActivityItem = {
  id: string;
  kind: AccountActivityKind;
  title: string;
  amount_cents: number;
  date: string;
  note: string | null;
  expense?: Expense;
  income?: Income;
};

export type Investment = {
  id: string;
  user_id: string;
  name: string;
  type: InvestmentType;
  value_cents: number;
  note: string | null;
  created_at: string;
  updated_at: string;
};

export type Debt = {
  id: string;
  user_id: string;
  name: string;
  kind: DebtKind;
  balance_cents: number;
  interest_rate: number | null;
  min_payment_cents: number | null;
  due_day: number | null;
  installments_total: number | null;
  installments_remaining: number | null;
  created_at: string;
  updated_at: string;
};

export type Bill = {
  id: string;
  user_id: string;
  name: string;
  kind: BillKind;
  amount_cents: number;
  due_date: string;
  is_recurring: boolean;
  is_paid: boolean;
  created_at: string;
  updated_at: string;
};

export type FinanceSummary = {
  totalIncomeCents: number;
  totalExpenseCents: number;
  cashFlowCents: number;
  totalInvestmentsCents: number;
  totalDebtsCents: number;
  totalCreditOwedCents: number;
  totalCashCents: number;
  dueThisMonthCents: number;
  monthIncomeCents: number;
  monthExpenseCents: number;
};

export type CreditStatementStatus = "open" | "billed" | "paid";

export type CreditStatementCharge = {
  id: string;
  date: string;
  category: string;
  note: string | null;
  amount_cents: number;
  paid_cents: number;
  remaining_cents: number;
};

export type CreditStatement = {
  account: AccountWithBalance;
  period_start: string;
  period_end: string;
  due_date: string;
  billed_cents: number;
  paid_cents: number;
  remaining_cents: number;
  status: CreditStatementStatus;
  charges: CreditStatementCharge[];
};

export type DueItem =
  | {
      source: "bill";
      dueDate: string;
      amountCents: number;
      bill: Bill;
    }
  | {
      source: "debt";
      dueDate: string;
      amountCents: number;
      debt: Debt;
    }
  | {
      source: "credit";
      dueDate: string;
      amountCents: number;
      account: AccountWithBalance;
      statement: CreditStatement;
    };

export type ActivityItem = {
  id: string;
  kind: "expense" | "income" | "investment" | "debt" | "bill";
  title: string;
  amountCents: number;
  date: string;
};
