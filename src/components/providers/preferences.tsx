"use client";

import { createContext, useContext, useMemo } from "react";
import type { Account, Bill } from "@/types/finance";
import { formatCurrency } from "@/lib/money";
import { DEFAULT_CURRENCY, DEFAULT_LOCALE } from "@/lib/countries";

type Preferences = {
  currency: string;
  locale: string;
  accounts: Account[];
  bills: Bill[];
  format: (cents: number) => string;
};

const PreferencesContext = createContext<Preferences>({
  currency: DEFAULT_CURRENCY,
  locale: DEFAULT_LOCALE,
  accounts: [],
  bills: [],
  format: (cents) => formatCurrency(cents),
});

export function PreferencesProvider({
  currency,
  locale,
  accounts,
  bills,
  children,
}: {
  currency: string;
  locale: string;
  accounts: Account[];
  bills: Bill[];
  children: React.ReactNode;
}) {
  const value = useMemo(
    () => ({
      currency,
      locale,
      accounts,
      bills,
      format: (cents: number) => formatCurrency(cents, currency, locale),
    }),
    [currency, locale, accounts, bills]
  );

  return (
    <PreferencesContext.Provider value={value}>
      {children}
    </PreferencesContext.Provider>
  );
}

export function usePreferences() {
  return useContext(PreferencesContext);
}

export function Money({
  cents,
  className,
}: {
  cents: number;
  className?: string;
}) {
  const { format } = usePreferences();
  return <span className={className}>{format(cents)}</span>;
}
