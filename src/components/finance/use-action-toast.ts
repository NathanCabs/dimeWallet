"use client";

import { useEffect, useRef } from "react";
import { toast } from "sonner";
import type { ActionResult } from "@/lib/actions/finance";

export function useActionToast(
  state: ActionResult | null,
  onSuccess?: () => void
) {
  const onSuccessRef = useRef(onSuccess);
  onSuccessRef.current = onSuccess;

  useEffect(() => {
    if (!state) return;
    if (state.ok) {
      toast.success("Saved");
      onSuccessRef.current?.();
    } else {
      toast.error(state.error);
    }
  }, [state]);
}
