import Link from "next/link";
import { EmptyState } from "@/components/finance/shared";
import { BillDialog, DebtDialog } from "@/components/finance/holdings";
import { DebtBalanceList, PayableSchedule } from "@/components/finance/payables";
import { listAccountsWithBalances, listBills, listCreditStatements, listDebts } from "@/lib/db/finance";
import { groupPayables } from "@/lib/payables";
import { isCreditAccount } from "@/lib/accounts";
import { Money } from "@/components/providers/preferences";
import { cn } from "@/lib/utils";
import { buttonVariants } from "@/components/ui/button";

export default async function PayablesPage() {
  const [bills, debts, accounts] = await Promise.all([
    listBills(),
    listDebts(),
    listAccountsWithBalances().catch(() => []),
  ]);
  const credits = accounts.filter(isCreditAccount);
  const statements = await listCreditStatements(accounts).catch(() => []);
  const groups = groupPayables(bills, debts, statements);
  const dueCount = groups.overdue.length + groups.upcoming.length;
  const owedCents = debts.reduce((sum, debt) => sum + debt.balance_cents, 0);
  const creditOwed = credits.reduce((sum, account) => sum + account.owed_cents, 0);
  const empty = bills.length === 0 && debts.length === 0 && credits.length === 0;

  if (empty) {
    return (
      <EmptyState
        title="Nothing to track yet"
        description="Add a bill for this cycle, a loan you still owe, or a credit line in Wallet."
        action={
          <div className="flex flex-wrap gap-2">
            <BillDialog />
            <DebtDialog />
          </div>
        }
      />
    );
  }

  return (
    <>
      <section className="mb-10">
        <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">To pay</p>
            <p className="mt-1 font-heading text-2xl font-semibold tabular-nums tracking-tight sm:text-3xl">
              <Money cents={groups.dueTotalCents} />
            </p>
            <p className="mt-0.5 text-sm text-muted-foreground">
              {dueCount === 0
                ? "Caught up this month"
                : `${dueCount} left this month`}
            </p>
          </div>
          <BillDialog />
        </div>
        <PayableSchedule
          overdue={groups.overdue}
          upcoming={groups.upcoming}
          later={groups.later}
          paid={groups.paid}
        />
      </section>

      {credits.length > 0 ? (
        <p className="mb-8 text-sm text-muted-foreground">
          Credit lines owe{" "}
          <span className="tabular-nums text-destructive">
            <Money cents={creditOwed} />
          </span>
          . Charge and pay them in{" "}
          <Link href="/wallet" className={cn(buttonVariants({ variant: "link" }), "h-auto p-0")}>
            Wallet
          </Link>
          .
        </p>
      ) : null}

      <section>
        <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Still owed</p>
            <p
              className={cn(
                "mt-1 font-heading text-xl font-semibold tabular-nums tracking-tight sm:text-2xl",
                owedCents > 0 && "text-destructive"
              )}
            >
              <Money cents={owedCents} />
            </p>
            <p className="mt-0.5 text-sm text-muted-foreground">Loans only</p>
          </div>
          <DebtDialog />
        </div>
        {debts.length === 0 ? (
          <p className="text-sm text-muted-foreground">No remaining loan balances.</p>
        ) : (
          <DebtBalanceList items={debts} />
        )}
      </section>
    </>
  );
}
