import Link from "next/link";
import { PageHeader } from "@/components/layout/nav";
import { SummaryStat, EmptyState } from "@/components/finance/shared";
import { IncomeExpenseChart } from "@/components/charts/income-expense-chart";
import { ExpenseDialog, IncomeDialog } from "@/components/finance/transactions";
import { BillDialog, DebtDialog, InvestmentDialog } from "@/components/finance/holdings";
import { AccountDialog, WalletGrid } from "@/components/finance/wallet";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  getRecentActivity,
  getSummary,
  hasAnyData,
  listAccountsWithBalances,
  listCreditStatements,
} from "@/lib/db/finance";
import { currentMonthParam } from "@/lib/money";
import { LoadSampleButton } from "@/components/finance/load-sample-button";
import { Money } from "@/components/providers/preferences";
import { cn } from "@/lib/utils";
import { createClient } from "@/lib/supabase/server";
import { isDemoOwner } from "@/lib/demo";
import type { AccountWithBalance, CreditStatement } from "@/types/finance";

export default async function DashboardPage() {
  const month = currentMonthParam();
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const demoOwner = isDemoOwner(user?.id);
  let summary;
  let activity;
  let empty = false;
  let accounts: AccountWithBalance[] = [];
  let statements: CreditStatement[] = [];

  try {
    [summary, activity, empty, accounts] = await Promise.all([
      getSummary(month),
      getRecentActivity(8),
      hasAnyData().then((v) => !v),
      listAccountsWithBalances().catch(() => []),
    ]);
    statements = await listCreditStatements(accounts).catch(() => []);
  } catch {
    return (
      <div className="animate-fade-in space-y-4">
        <PageHeader
          title="Dashboard"
          description="Connect Supabase to start tracking."
        />
        <EmptyState
          title="Database not ready"
          description="Add your Supabase URL and anon key to .env.local, then run the SQL in supabase/migrations in the SQL editor."
        />
      </div>
    );
  }

  return (
    <div className="animate-fade-in mx-auto w-full max-w-5xl">
      <PageHeader
        title="Dashboard"
        description="Your money at a glance this month."
        actions={
          <div className="flex flex-wrap gap-2">
            <ExpenseDialog />
            <IncomeDialog />
          </div>
        }
      />

      {empty ? (
        <div className="mb-8">
          <EmptyState
            title="Nothing here yet"
            description={
              demoOwner
                ? "Add a wallet, log an expense, or load sample data to explore."
                : "Add a wallet, then log income and expenses."
            }
            action={
              <div className="flex flex-wrap gap-2">
                <AccountDialog
                  trigger={
                    <Button variant={demoOwner ? "outline" : "default"}>
                      Add a wallet
                    </Button>
                  }
                />
                {demoOwner ? <LoadSampleButton /> : null}
              </div>
            }
          />
        </div>
      ) : null}

      <section className="mb-10">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-heading text-lg font-semibold sm:text-xl">Wallet</h2>
          <Link
            href="/wallet"
            className={cn(buttonVariants({ variant: "ghost", size: "sm" }))}
          >
            Manage
          </Link>
        </div>
        <WalletGrid accounts={accounts} statements={statements} />
      </section>

      <section className="grid gap-6 md:grid-cols-2 md:gap-8">
        <div className="rounded-2xl bg-card p-5 ring-1 ring-foreground/8">
          <SummaryStat
            label="Cash"
            cents={summary.totalCashCents}
            hint="Wallets and banks"
          />
          <SummaryStat label="Investments" cents={summary.totalInvestmentsCents} />
          <SummaryStat
            label="Credit owed"
            cents={summary.totalCreditOwedCents}
            tone="negative"
            hint="Cards and Pay Later"
          />
          <SummaryStat
            label="Loans"
            cents={summary.totalDebtsCents}
            tone="negative"
            hint="Remaining principal"
          />
          <SummaryStat
            label="Due this month"
            cents={summary.dueThisMonthCents}
            hint="Bills, card payments, and loans"
          />
        </div>
        <div className="rounded-2xl bg-card p-5 ring-1 ring-foreground/8">
          <h2 className="mb-3 text-xs font-medium uppercase tracking-wide text-muted-foreground">
            This month
          </h2>
          <IncomeExpenseChart
            incomeCents={summary.monthIncomeCents}
            expenseCents={summary.monthExpenseCents}
          />
          <div className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-sm">
            <p>
              <span className="text-muted-foreground">Income </span>
              <span className="tabular-nums text-primary">
                <Money cents={summary.monthIncomeCents} />
              </span>
            </p>
            <p>
              <span className="text-muted-foreground">Spent </span>
              <span className="tabular-nums">
                <Money cents={summary.monthExpenseCents} />
              </span>
            </p>
          </div>
        </div>
      </section>

      <section className="mt-10">
        <div className="mb-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="font-heading text-lg font-semibold sm:text-xl">Recent activity</h2>
          <div className="flex flex-wrap gap-2">
            <InvestmentDialog
              trigger={
                <Button variant="outline" size="sm">
                  Invest
                </Button>
              }
            />
            <DebtDialog
              trigger={
                <Button variant="outline" size="sm">
                  Loan
                </Button>
              }
            />
            <BillDialog
              trigger={
                <Button variant="outline" size="sm">
                  Bill
                </Button>
              }
            />
          </div>
        </div>
        {activity.length === 0 ? (
          <p className="text-sm text-muted-foreground">No activity yet.</p>
        ) : (
          <ul className="divide-y divide-border rounded-2xl bg-card px-4 ring-1 ring-foreground/8">
            {activity.map((item, i) => (
              <li
                key={`${item.kind}-${item.id}`}
                className="animate-list-item flex items-center justify-between gap-3 py-3"
                style={{ animationDelay: `${i * 40}ms` }}
              >
                <div className="min-w-0">
                  <p className="text-sm font-medium capitalize">
                    {item.kind}
                    <span className="font-normal text-muted-foreground">
                      {" "}
                      · {item.title}
                    </span>
                  </p>
                  <p className="text-sm text-muted-foreground">{item.date}</p>
                </div>
                <span
                  className={`shrink-0 tabular-nums text-sm ${
                    item.amountCents > 0 ? "text-primary" : ""
                  }`}
                >
                  <Money cents={item.amountCents} />
                </span>
              </li>
            ))}
          </ul>
        )}
        <p className="mt-4 text-sm">
          <Link href="/expenses" className="text-primary underline-offset-4 hover:underline">
            View expenses
          </Link>
          {" · "}
          <Link href="/income" className="text-primary underline-offset-4 hover:underline">
            View income
          </Link>
          {" · "}
          <Link href="/payables" className="text-primary underline-offset-4 hover:underline">
            View payables
          </Link>
        </p>
      </section>
    </div>
  );
}
