import { PageHeader } from "@/components/layout/nav";
import { LoadSampleButton } from "@/components/finance/load-sample-button";
import { DeleteDataButton } from "@/components/finance/delete-data-button";
import { LocaleForm } from "@/components/finance/locale-form";
import { Button } from "@/components/ui/button";
import { signOutAction } from "@/lib/actions/finance";
import { createClient } from "@/lib/supabase/server";
import { getProfile, hasAnyData } from "@/lib/db/finance";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { DEFAULT_COUNTRY, DEFAULT_CURRENCY } from "@/lib/countries";
import { isDemoOwner } from "@/lib/demo";

export default async function SettingsPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const demoOwner = isDemoOwner(user?.id);

  let empty = true;
  let country = DEFAULT_COUNTRY;
  let currency = DEFAULT_CURRENCY;
  try {
    empty = !(await hasAnyData());
  } catch {
    empty = true;
  }
  try {
    const profile = await getProfile();
    country = profile.country;
    currency = profile.currency;
  } catch {
    // Profiles table may not exist until 002 is applied.
  }

  return (
    <div className="animate-fade-in mx-auto w-full max-w-3xl">
      <PageHeader
        title="Settings"
        description="Country, currency, appearance, and your account."
      />

      <section className="space-y-8">
        <div className="rounded-2xl bg-card p-5 ring-1 ring-foreground/8">
          <h2 className="text-base font-medium">Appearance</h2>
          <p className="mt-1 mb-3 max-w-md text-sm leading-relaxed text-muted-foreground">
            Dark is the default. Light mode uses a warm beige instead of white.
          </p>
          <ThemeToggle />
        </div>

        <div className="rounded-2xl bg-card p-5 ring-1 ring-foreground/8">
          <h2 className="text-base font-medium">Country and currency</h2>
          <p className="mt-1 mb-4 max-w-md text-sm leading-relaxed text-muted-foreground">
            Pick where you are. Amounts throughout the app follow that currency.
          </p>
          <LocaleForm country={country} currency={currency} />
        </div>

        <div className="rounded-2xl bg-card p-5 ring-1 ring-foreground/8">
          <h2 className="text-base font-medium">Account</h2>
          <p className="mt-1 text-sm text-muted-foreground">{user?.email}</p>
          <form action={signOutAction} className="mt-4">
            <Button type="submit" variant="outline">
              Sign out
            </Button>
          </form>
        </div>

        {demoOwner ? (
          <div className="rounded-2xl bg-card p-5 ring-1 ring-foreground/8">
            <h2 className="text-base font-medium">Sample data</h2>
            <p className="mt-1 max-w-md text-sm leading-relaxed text-muted-foreground">
              Load a demo wallet to explore the app. Delete your data below if
              you want to reload it.
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              {empty ? (
                <LoadSampleButton />
              ) : (
                <p className="self-center text-sm text-muted-foreground">
                  Delete your data first if you want to reload the demo.
                </p>
              )}
            </div>
          </div>
        ) : null}

        <div className="rounded-2xl bg-card p-5 ring-1 ring-foreground/8">
          <h2 className="text-base font-medium">Your data</h2>
          <p className="mt-1 max-w-md text-sm leading-relaxed text-muted-foreground">
            Remove wallets, transactions, investments, and payables. Your login
            stays so you can start over.
          </p>
          <div className="mt-4">
            <DeleteDataButton />
          </div>
        </div>
      </section>
    </div>
  );
}
