import { PageHeader } from "@/components/layout/nav";
import { EmptyState } from "@/components/finance/shared";
import { InvestmentDialog, InvestmentList } from "@/components/finance/holdings";
import { listInvestments } from "@/lib/db/finance";
import { Money } from "@/components/providers/preferences";

export default async function InvestmentsPage() {
  const items = await listInvestments();
  const total = items.reduce((s, e) => s + e.value_cents, 0);

  return (
    <div className="animate-fade-in mx-auto w-full max-w-3xl">
      <PageHeader
        title="Investments"
        description="Simple holdings tracker — not a brokerage."
        actions={<InvestmentDialog />}
      />

      {items.length === 0 ? (
        <EmptyState
          title="No holdings yet"
          description="Add stocks, crypto, funds, or other assets you own."
          action={<InvestmentDialog />}
        />
      ) : (
        <>
          <p className="mb-6 text-sm">
            <span className="text-muted-foreground">Portfolio total </span>
            <span className="font-heading text-2xl tabular-nums">
              <Money cents={total} />
            </span>
          </p>
          <InvestmentList items={items} />
        </>
      )}
    </div>
  );
}
