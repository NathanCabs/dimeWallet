"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { clearAllDataAction } from "@/lib/actions/finance";

const CONFIRM_WORD = "DELETE";

export function DeleteDataButton() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [confirmation, setConfirmation] = useState("");
  const canDelete = confirmation === CONFIRM_WORD;

  async function onDelete() {
    if (!canDelete || pending) return;
    setPending(true);
    const result = await clearAllDataAction();
    setPending(false);
    if (result.ok) {
      toast.success("Your data was deleted");
      setOpen(false);
      setConfirmation("");
      router.refresh();
    } else {
      toast.error(result.error);
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (pending) return;
        setOpen(next);
        if (!next) setConfirmation("");
      }}
    >
      <DialogTrigger render={<Button variant="destructive" />}>
        Delete my data
      </DialogTrigger>
      <DialogContent className="sm:max-w-md" showCloseButton={!pending}>
        <DialogHeader>
          <DialogTitle>Delete all of your data?</DialogTitle>
          <DialogDescription>
            This removes wallets, transfers, expenses, income, investments,
            bills, and loans. Your login stays, so you can start over. This
            cannot be undone.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-2">
          <Label htmlFor="delete-confirm">
            Type {CONFIRM_WORD} to confirm
          </Label>
          <Input
            id="delete-confirm"
            value={confirmation}
            onChange={(e) => setConfirmation(e.currentTarget.value)}
            autoComplete="off"
            disabled={pending}
            placeholder={CONFIRM_WORD}
          />
        </div>
        <DialogFooter>
          <DialogClose render={<Button variant="outline" disabled={pending} />}>
            Cancel
          </DialogClose>
          <Button
            variant="destructive"
            disabled={!canDelete || pending}
            onClick={onDelete}
          >
            {pending ? "Deleting…" : "Delete my data"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
