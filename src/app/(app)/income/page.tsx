import { PageHeader } from "@/components/layout/nav";
import { EmptyState, MonthFilter } from "@/components/finance/shared";
import { IncomeDialog, IncomeList } from "@/components/finance/transactions";
import { listIncome } from "@/lib/db/finance";
import { currentMonthParam } from "@/lib/money";
import { Money } from "@/components/providers/preferences";

export default async function IncomePage({
  searchParams,
}: {
  searchParams: Promise<{ month?: string }>;
}) {
  const params = await searchParams;
  const month = params.month || currentMonthParam();
  const items = await listIncome(month);
  const total = items.reduce((s, e) => s + e.amount_cents, 0);

  return (
    <div className="animate-fade-in mx-auto w-full max-w-3xl">
      <PageHeader
        title="Income"
        description="Money coming in."
        actions={
          <>
            <MonthFilter month={month} basePath="/income" />
            <IncomeDialog />
          </>
        }
      />

      {items.length === 0 ? (
        <EmptyState
          title="No income this month"
          description="Add a paycheck or freelance payment to get started."
          action={<IncomeDialog />}
        />
      ) : (
        <>
          <p className="mb-6 text-sm">
            <span className="text-muted-foreground">Total </span>
            <span className="tabular-nums font-medium text-primary">
              <Money cents={total} />
            </span>
          </p>
          <IncomeList items={items} />
        </>
      )}
    </div>
  );
}
