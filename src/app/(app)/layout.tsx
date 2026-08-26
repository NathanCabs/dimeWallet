import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { AppShell } from "@/components/layout/app-shell";
import { PreferencesProvider } from "@/components/providers/preferences";
import {
  getProfile,
  listAccounts,
  listAccountsWithBalances,
  listBills,
} from "@/lib/db/finance";
import {
  DEFAULT_CURRENCY,
  DEFAULT_LOCALE,
  localeFor,
} from "@/lib/countries";
import type { Account, Bill } from "@/types/finance";

export default async function ProtectedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/sign-in");
  }

  let currency = DEFAULT_CURRENCY;
  let locale = DEFAULT_LOCALE;
  let accounts: Account[] = [];
  let bills: Bill[] = [];

  try {
    const profile = await getProfile();
    currency = profile.currency;
    locale = localeFor(profile.country, profile.currency);
    try {
      accounts = await listAccountsWithBalances();
    } catch {
      accounts = await listAccounts();
    }
    bills = await listBills().catch(() => []);
  } catch {
    // Schema may not include profiles/accounts yet.
  }

  return (
    <PreferencesProvider
      currency={currency}
      locale={locale}
      accounts={accounts}
      bills={bills}
    >
      <AppShell email={user.email}>{children}</AppShell>
    </PreferencesProvider>
  );
}
