"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { clearAllDataAction } from "@/lib/actions/finance";

export function ClearDataButton() {
  const [pending, setPending] = useState(false);

  return (
    <Button
      variant="destructive"
      disabled={pending}
      onClick={async () => {
        if (
          !confirm(
            "Remove all expenses, income, wallets, investments, debts, and bills? This cannot be undone."
          )
        ) {
          return;
        }
        setPending(true);
        const result = await clearAllDataAction();
        setPending(false);
        if (result.ok) toast.success("All data cleared");
        else toast.error(result.error);
      }}
    >
      {pending ? "Clearing…" : "Clear all data"}
    </Button>
  );
}
