import { PageHeader } from "@/components/layout/nav";
import { EmptyState } from "@/components/finance/shared";
import { AccountDialog, WalletGrid } from "@/components/finance/wallet";
import { Money } from "@/components/providers/preferences";
import { listAccountsWithBalances, listCreditStatements } from "@/lib/db/finance";
import { isCreditAccount } from "@/lib/accounts";

export default async function WalletPage() {
  let accounts;
  try {
    accounts = await listAccountsWithBalances();
  } catch {
    return (
      <div className="animate-fade-in mx-auto w-full max-w-5xl">
        <PageHeader title="Wallet" description="Your accounts in one place." />
        <EmptyState
          title="Wallet tables not ready"
          description="Run supabase/migrations/002_wallets_profiles.sql, 004_credit_accounts.sql, and 005_credit_statements.sql in the Supabase SQL editor, then refresh."
        />
      </div>
    );
  }

  const cash = accounts.filter((account) => !isCreditAccount(account));
  const credit = accounts.filter(isCreditAccount);
  const statements = await listCreditStatements(accounts).catch(() => []);
  const cashTotal = cash.reduce((sum, account) => sum + account.balance_cents, 0);
  const creditOwed = credit.reduce((sum, account) => sum + account.owed_cents, 0);

  return (
    <div className="animate-fade-in mx-auto w-full max-w-5xl">
      <PageHeader
        title="Wallet"
        description="Cash you have, and credit lines you charge."
        actions={<AccountDialog />}
      />

      {accounts.length > 0 ? (
        <div className="mb-6 flex flex-wrap gap-x-6 gap-y-2 text-sm">
          <p className="text-muted-foreground">
            Cash{" "}
            <span className="font-heading text-xl font-semibold text-foreground sm:text-2xl">
              <Money cents={cashTotal} />
            </span>
          </p>
          {credit.length > 0 ? (
            <p className="text-muted-foreground">
              Credit owed{" "}
              <span className="font-heading text-xl font-semibold text-destructive sm:text-2xl">
                <Money cents={creditOwed} />
              </span>
            </p>
          ) : null}
        </div>
      ) : null}

      <WalletGrid accounts={accounts} statements={statements} />
    </div>
  );
}
