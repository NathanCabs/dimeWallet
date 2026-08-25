import { PageHeader } from "@/components/layout/nav";
import { EmptyState, PeriodFilter } from "@/components/finance/shared";
import {
  ExpenseDialog,
  ExpenseList,
  GroupedExpenseList,
} from "@/components/finance/transactions";
import { listExpenses } from "@/lib/db/finance";
import { currentDateParam, currentMonthParam } from "@/lib/money";
import { Money } from "@/components/providers/preferences";

export default async function ExpensesPage({
  searchParams,
}: {
  searchParams: Promise<{ month?: string; date?: string; view?: string }>;
}) {
  const params = await searchParams;
  const view = params.view === "day" ? "day" : "month";
  const month =
    params.month ||
    (params.date ? params.date.slice(0, 7) : currentMonthParam());
  const date =
    params.date ||
    (month === currentMonthParam() ? currentDateParam() : `${month}-01`);
  const expenses = await listExpenses(
    view === "day" ? { date } : { month }
  );

  const byCategory = expenses.reduce(
    (acc, e) => {
      acc[e.category] = (acc[e.category] ?? 0) + e.amount_cents;
      return acc;
    },
    {} as Record<string, number>
  );
  const total = expenses.reduce((s, e) => s + e.amount_cents, 0);

  return (
    <div className="animate-fade-in mx-auto w-full max-w-3xl">
      <PageHeader
        title="Expenses"
        description="Where your money went."
        actions={
          <>
            <PeriodFilter
              view={view}
              month={month}
              date={date}
              basePath="/expenses"
            />
            <ExpenseDialog defaultDate={view === "day" ? date : undefined} />
          </>
        }
      />

      {expenses.length === 0 ? (
        <EmptyState
          title={view === "day" ? "No expenses this day" : "No expenses this month"}
          description="Log a purchase to start seeing category totals."
          action={<ExpenseDialog defaultDate={view === "day" ? date : undefined} />}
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
          {view === "day" ? (
            <ExpenseList expenses={expenses} hideDate />
          ) : (
            <GroupedExpenseList expenses={expenses} />
          )}
        </>
      )}
    </div>
  );
}
