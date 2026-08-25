import Link from "next/link";
import { redirect } from "next/navigation";
import { PageHeader } from "@/components/layout/nav";
import { EmptyState } from "@/components/finance/shared";
import { AccountGlyph } from "@/components/finance/account-icons";
import {
  AccountActivityList,
  ExpenseDialog,
  IncomeDialog,
} from "@/components/finance/transactions";
import { WalletAccountActions } from "@/components/finance/wallet";
import { Money } from "@/components/providers/preferences";
import { isCreditAccount } from "@/lib/accounts";
import {
  getAccountWithBalance,
  listAccountActivity,
  listAccountsWithBalances,
  listCreditStatements,
} from "@/lib/db/finance";
import { nextUnpaidStatement, statementsByAccount } from "@/lib/credit-statements";
import { ACCOUNT_KIND_LABELS } from "@/types/finance";

export default async function WalletAccountPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  let account;
  try {
    account = await getAccountWithBalance(id);
  } catch {
    return (
      <div className="animate-fade-in mx-auto w-full max-w-3xl">
        <PageHeader title="Wallet" />
        <EmptyState
          title="Wallet tables not ready"
          description="Run the wallet SQL migrations in the Supabase SQL editor, then refresh."
        />
      </div>
    );
  }

  if (!account) {
    redirect("/wallet");
  }

  const [accounts, activity] = await Promise.all([
    listAccountsWithBalances(),
    listAccountActivity(account.id),
  ]);
  const statements = await listCreditStatements(accounts).catch(() => []);
  const statement =
    nextUnpaidStatement(statementsByAccount(statements).get(account.id) ?? []) ??
    null;
  const credit = isCreditAccount(account);
  const inflow = activity
    .filter((item) => item.amount_cents > 0)
    .reduce((sum, item) => sum + item.amount_cents, 0);
  const outflow = activity
    .filter((item) => item.amount_cents < 0)
    .reduce((sum, item) => sum + item.amount_cents, 0);

  return (
    <div className="animate-fade-in mx-auto w-full max-w-3xl">
      <Link
        href="/wallet"
        className="mb-3 inline-block text-sm text-muted-foreground hover:text-foreground"
      >
        Wallet
      </Link>
      <PageHeader
        title={account.name}
        description={ACCOUNT_KIND_LABELS[account.account_kind]}
        actions={
          <>
            <WalletAccountActions
              account={account}
              payFrom={accounts}
              statement={statement}
            />
            <ExpenseDialog defaultAccountId={account.id} />
            {credit ? null : <IncomeDialog defaultAccountId={account.id} />}
          </>
        }
      />

      <div className="mb-8 flex items-start gap-4">
        <AccountGlyph icon={account.icon} color={account.color} />
        <div>
          {credit ? (
            <>
              <p className="font-heading text-xl font-semibold tabular-nums tracking-tight sm:text-2xl">
                <Money cents={account.available_cents} />
              </p>
              <p className="mt-1 text-sm text-muted-foreground">
                available · owed{" "}
                <span className="text-destructive">
                  <Money cents={account.owed_cents} />
                </span>
              </p>
            </>
          ) : (
            <p
              className={`font-heading text-xl font-semibold tabular-nums tracking-tight sm:text-2xl ${
                account.balance_cents < 0 ? "text-destructive" : ""
              }`}
            >
              <Money cents={account.balance_cents} />
            </p>
          )}
          {activity.length > 0 ? (
            <p className="mt-2 text-sm text-muted-foreground">
              In{" "}
              <span className="tabular-nums text-primary">
                <Money cents={inflow} />
              </span>
              {" · "}
              Out{" "}
              <span className="tabular-nums">
                <Money cents={Math.abs(outflow)} />
              </span>
            </p>
          ) : null}
        </div>
      </div>

      {activity.length === 0 ? (
        <EmptyState
          title="No transactions yet"
          description={
            credit
              ? "Charges and payments on this line will show up here."
              : "Expenses and income on this wallet will show up here."
          }
          action={
            <div className="flex flex-wrap gap-2">
              <ExpenseDialog defaultAccountId={account.id} />
              {credit ? null : <IncomeDialog defaultAccountId={account.id} />}
            </div>
          }
        />
      ) : (
        <AccountActivityList items={activity} />
      )}
    </div>
  );
}
