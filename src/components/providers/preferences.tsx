"use client";

import { createContext, useContext, useMemo } from "react";
import type { Account } from "@/types/finance";
import { formatCurrency } from "@/lib/money";
import { DEFAULT_CURRENCY, DEFAULT_LOCALE } from "@/lib/countries";

type Preferences = {
  currency: string;
  locale: string;
  accounts: Account[];
  format: (cents: number) => string;
};

const PreferencesContext = createContext<Preferences>({
  currency: DEFAULT_CURRENCY,
  locale: DEFAULT_LOCALE,
  accounts: [],
  format: (cents) => formatCurrency(cents),
});

export function PreferencesProvider({
  currency,
  locale,
  accounts,
  children,
}: {
  currency: string;
  locale: string;
  accounts: Account[];
  children: React.ReactNode;
}) {
  const value = useMemo(
    () => ({
      currency,
      locale,
      accounts,
      format: (cents: number) => formatCurrency(cents, currency, locale),
    }),
    [currency, locale, accounts]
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
