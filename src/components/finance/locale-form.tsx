"use client";

import { useActionState, useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  updateProfileAction,
  type ActionResult,
} from "@/lib/actions/finance";
import { COUNTRIES, CURRENCIES, countryByCode } from "@/lib/countries";
import { FormSelect } from "@/components/finance/choice-field";

export function LocaleForm({
  country,
  currency,
}: {
  country: string;
  currency: string;
}) {
  const [selectedCountry, setSelectedCountry] = useState(country);
  const [selectedCurrency, setSelectedCurrency] = useState(currency);
  const [state, formAction, pending] = useActionState<ActionResult | null, FormData>(
    updateProfileAction,
    null
  );

  useEffect(() => {
    if (!state) return;
    if (state.ok) toast.success("Preferences saved");
    else toast.error(state.error);
  }, [state]);

  return (
    <form action={formAction} className="max-w-md space-y-4">
      <FormSelect
        id="country"
        name="country"
        label="Country"
        value={selectedCountry}
        onValueChange={(next) => {
          setSelectedCountry(next);
          const match = countryByCode(next);
          if (match) setSelectedCurrency(match.currency);
        }}
        options={COUNTRIES.map((item) => ({
          value: item.code,
          label: item.name,
        }))}
      />
      <p className="-mt-2 text-xs text-muted-foreground">
        Currency follows your country. You can still change it below.
      </p>
      <FormSelect
        id="currency"
        name="currency"
        label="Currency"
        value={selectedCurrency}
        onValueChange={setSelectedCurrency}
        options={CURRENCIES.map((code) => ({
          value: code,
          label: code,
        }))}
      />
      <Button type="submit" disabled={pending}>
        {pending ? "Saving…" : "Save"}
      </Button>
    </form>
  );
}
