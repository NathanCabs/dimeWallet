"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { loadSampleDataAction } from "@/lib/actions/finance";

export function LoadSampleButton() {
  const [pending, setPending] = useState(false);

  return (
    <Button
      disabled={pending}
      onClick={async () => {
        setPending(true);
        const result = await loadSampleDataAction();
        setPending(false);
        if (result.ok) toast.success("Sample data loaded");
        else toast.error(result.error);
      }}
    >
      {pending ? "Loading…" : "Load sample data"}
    </Button>
  );
}
