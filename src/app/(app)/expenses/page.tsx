import { PageHeader } from "@/components/layout/nav";
import { EmptyState, MonthFilter } from "@/components/finance/shared";
import { ExpenseDialog, ExpenseList } from "@/components/finance/transactions";
import { listExpenses } from "@/lib/db/finance";
import { currentMonthParam } from "@/lib/money";
import { Money } from "@/components/providers/preferences";

export default async function ExpensesPage({
  searchParams,
}: {
  searchParams: Promise<{ month?: string }>;
}) {
  const params = await searchParams;
  const month = params.month || currentMonthParam();
  const expenses = await listExpenses(month);

  const byCategory = expenses.reduce(
    (acc, e) => {
      acc[e.category] = (acc[e.category] ?? 0) + e.amount_cents;
      return acc;
    },
    {} as Record<string, number>
  );
  const total = expenses.reduce((s, e) => s + e.amount_cents, 0);

  return (
    <div className="animate-fade-in mx-auto max-w-3xl">
      <PageHeader
        title="Expenses"
        description="Where your money went."
        actions={
          <>
            <MonthFilter month={month} basePath="/expenses" />
            <ExpenseDialog />
          </>
        }
      />

      {expenses.length === 0 ? (
        <EmptyState
          title="No expenses this month"
          description="Log a purchase to start seeing category totals."
          action={<ExpenseDialog />}
        />
      ) : (
        <>
          <div className="mb-6 flex flex-wrap gap-x-6 gap-y-2 text-sm">
            <p>
              <span className="text-muted-foreground">Total </span>
              <span className="tabular-nums font-medium">
                <Money cents={total} />
              </span>
            </p>
            {Object.entries(byCategory).map(([cat, cents]) => (
              <p key={cat}>
                <span className="text-muted-foreground">{cat} </span>
                <span className="tabular-nums">
                  <Money cents={cents ?? 0} />
                </span>
              </p>
            ))}
          </div>
          <ExpenseList expenses={expenses} />
        </>
      )}
    </div>
  );
}
