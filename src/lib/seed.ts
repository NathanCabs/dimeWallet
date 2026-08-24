import { format, setDate, startOfMonth, endOfMonth, subDays } from "date-fns";

export function buildSampleData(userId: string, currency: string) {
  const today = new Date();
  const d = (daysAgo: number) => format(subDays(today, daysAgo), "yyyy-MM-dd");
  const thisMonth = (day: number) => {
    const last = endOfMonth(today).getDate();
    return format(setDate(startOfMonth(today), Math.min(day, last)), "yyyy-MM-dd");
  };
  const php = currency === "PHP";
  const n = (usdCents: number, phpCents: number) => (php ? phpCents : usdCents);

  const cash = (
    name: string,
    icon: string,
    color: string,
    starting: number
  ) => ({
    user_id: userId,
    name,
    icon,
    color,
    starting_balance_cents: starting,
    account_kind: "cash" as const,
    credit_limit_cents: null,
    due_day: null,
    statement_day: null,
    due_offset_days: null,
    min_payment_cents: null,
    installments_total: null,
    installments_remaining: null,
  });

  const credit = (
    name: string,
    kind: "credit_card" | "bnpl",
    limit: number,
    extras: {
      owed?: number;
      due_day?: number;
      statement_day?: number;
      due_offset_days?: number;
      min_payment_cents?: number;
      installments_total?: number | null;
      installments_remaining?: number | null;
    } = {}
  ) => ({
    user_id: userId,
    name,
    icon: "card",
    color: kind === "bnpl" ? "sky" : "violet",
    starting_balance_cents: extras.owed ?? 0,
    account_kind: kind,
    credit_limit_cents: limit,
    due_day: extras.due_day ?? null,
    statement_day: extras.statement_day ?? extras.due_day ?? null,
    due_offset_days: extras.due_offset_days ?? null,
    min_payment_cents: extras.min_payment_cents ?? null,
    installments_total: extras.installments_total ?? null,
    installments_remaining: extras.installments_remaining ?? null,
  });

  const accounts = php
    ? [
        cash("Cash", "cash", "amber", 350000),
        cash("GCash", "gcash", "blue", 850000),
        cash("Maya", "maya", "emerald", 420000),
        cash("BDO", "bdo", "blue", 2500000),
        credit("Credit card", "credit_card", 1000000, {
          statement_day: 25,
          due_offset_days: 15,
          min_payment_cents: 50000,
        }),
        credit("SPay Later", "bnpl", 2000000, {
          owed: 900000,
          statement_day: 10,
          due_offset_days: 15,
          min_payment_cents: 300000,
          installments_total: 6,
          installments_remaining: 3,
        }),
      ]
    : [
        cash("Cash", "cash", "amber", 8500),
        cash("Checking", "bank", "blue", 240000),
        cash("Savings", "savings", "emerald", 180000),
        credit("Credit card", "credit_card", 1000000, {
          statement_day: 25,
          due_offset_days: 15,
          min_payment_cents: 5000,
        }),
        credit("Pay later", "bnpl", 50000, {
          owed: 18000,
          statement_day: 10,
          due_offset_days: 15,
          min_payment_cents: 6000,
          installments_total: 6,
          installments_remaining: 3,
        }),
      ];

  return {
    accounts,
    expenses: [
      {
        user_id: userId,
        amount_cents: n(1250, 125000),
        category: "Food",
        note: "Groceries",
        date: d(2),
        account: php ? "GCash" : "Checking",
      },
      {
        user_id: userId,
        amount_cents: n(4500, 15000),
        category: "Transport",
        note: "Transit pass",
        date: d(5),
        account: php ? "Maya" : "Cash",
      },
      {
        user_id: userId,
        amount_cents: n(18000, 850000),
        category: "Housing",
        note: "Rent share",
        date: d(8),
        account: php ? "BDO" : "Checking",
      },
      {
        user_id: userId,
        amount_cents: n(3200, 45000),
        category: "Entertainment",
        note: "Movie night",
        date: d(1),
        account: php ? "GCash" : "Cash",
      },
      {
        user_id: userId,
        amount_cents: n(8900, 280000),
        category: "Utilities",
        note: "Electricity",
        date: d(12),
        account: php ? "BDO" : "Checking",
      },
      {
        user_id: userId,
        amount_cents: n(3000, 300000),
        category: "Food",
        note: "Dinner on card",
        date: d(3),
        account: "Credit card",
      },
    ],
    income: [
      {
        user_id: userId,
        amount_cents: n(350000, 3500000),
        source: "Salary",
        note: "Monthly paycheck",
        date: d(10),
        account: php ? "BDO" : "Checking",
      },
      {
        user_id: userId,
        amount_cents: n(45000, 800000),
        source: "Freelance",
        note: "Design gig",
        date: d(4),
        account: php ? "GCash" : "Checking",
      },
    ],
    investments: [
      {
        user_id: userId,
        name: "Index Fund ETF",
        type: "Fund",
        value_cents: n(520000, 5200000),
        note: "Long-term",
      },
      {
        user_id: userId,
        name: "Blue-chip stock",
        type: "Stock",
        value_cents: n(185000, 1850000),
        note: null,
      },
    ],
    debts: [
      {
        user_id: userId,
        name: "Student loan",
        kind: "loan",
        balance_cents: n(420000, 4200000),
        interest_rate: 4.5,
        min_payment_cents: n(25000, 250000),
        due_day: 15,
        installments_total: null,
        installments_remaining: null,
      },
    ],
    bills: [
      {
        user_id: userId,
        name: "Internet",
        kind: "utility",
        amount_cents: n(6500, 169900),
        due_date: thisMonth(5),
        is_recurring: true,
        is_paid: false,
      },
      {
        user_id: userId,
        name: "Phone",
        kind: "utility",
        amount_cents: n(4800, 99900),
        due_date: thisMonth(12),
        is_recurring: true,
        is_paid: true,
      },
      {
        user_id: userId,
        name: php ? "Netflix" : "Streaming",
        kind: "subscription",
        amount_cents: n(1599, 14900),
        due_date: thisMonth(20),
        is_recurring: true,
        is_paid: false,
      },
      {
        user_id: userId,
        name: "Rent",
        kind: "rent",
        amount_cents: n(18000, 850000),
        due_date: thisMonth(1),
        is_recurring: true,
        is_paid: false,
      },
    ],
  };
}
