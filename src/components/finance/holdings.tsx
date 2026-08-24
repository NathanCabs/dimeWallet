"use client";

import { useActionState, useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  createInvestmentAction,
  updateInvestmentAction,
  deleteInvestmentAction,
  createDebtAction,
  updateDebtAction,
  createBillAction,
  updateBillAction,
  type ActionResult,
} from "@/lib/actions/finance";
import {
  BILL_KIND_OPTIONS,
  DEBT_KIND_OPTIONS,
  INVESTMENT_TYPES,
  type Bill,
  type BillKind,
  type Debt,
  type DebtKind,
  type Investment,
} from "@/types/finance";
import { centsToDollars } from "@/lib/money";
import { Pencil, Plus } from "lucide-react";
import { DeleteButton } from "@/components/finance/transactions";
import { ChoiceField, FormSelect } from "@/components/finance/choice-field";
import { Money } from "@/components/providers/preferences";

function useActionToast(state: ActionResult | null, onSuccess?: () => void) {
  useEffect(() => {
    if (!state) return;
    if (state.ok) {
      toast.success("Saved");
      onSuccess?.();
    } else {
      toast.error(state.error);
    }
  }, [state, onSuccess]);
}

export function InvestmentDialog({
  item,
  trigger,
}: {
  item?: Investment;
  trigger?: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [formKey, setFormKey] = useState(0);
  const action = item
    ? updateInvestmentAction.bind(null, item.id)
    : createInvestmentAction;
  const [state, formAction, pending] = useActionState<ActionResult | null, FormData>(
    action,
    null
  );
  useActionToast(state, () => setOpen(false));

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (next) setFormKey((k) => k + 1);
      }}
    >
      {trigger ? (
        <span className="inline-flex" onClick={() => setOpen(true)}>
          {trigger}
        </span>
      ) : (
        <Button size="sm" type="button" onClick={() => setOpen(true)}>
          <Plus className="size-4" />
          Add holding
        </Button>
      )}
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{item ? "Edit investment" : "Add investment"}</DialogTitle>
        </DialogHeader>
        <form key={formKey} action={formAction} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="name">Name</Label>
            <Input id="name" name="name" required defaultValue={item?.name ?? ""} />
          </div>
          <ChoiceField
            id="type"
            name="type"
            label="Type"
            options={INVESTMENT_TYPES}
            defaultValue={item?.type ?? "Stock"}
          />
          <div className="space-y-2">
            <Label htmlFor="value">Current value</Label>
            <Input
              id="value"
              name="value"
              type="number"
              step="0.01"
              min="0.01"
              required
              defaultValue={item ? centsToDollars(item.value_cents) : ""}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="note">Note</Label>
            <Textarea id="note" name="note" rows={2} defaultValue={item?.note ?? ""} />
          </div>
          <Button type="submit" className="w-full" disabled={pending}>
            {pending ? "Saving…" : "Save"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function InvestmentList({ items }: { items: Investment[] }) {
  return (
    <ul className="divide-y divide-border rounded-2xl bg-card px-4 ring-1 ring-foreground/8">
      {items.map((item, i) => (
        <li
          key={item.id}
          className="animate-list-item flex items-center justify-between gap-3 py-3"
          style={{ animationDelay: `${i * 40}ms` }}
        >
          <div className="min-w-0">
            <p className="truncate text-sm font-medium">{item.name}</p>
            <p className="text-xs text-muted-foreground">
              {item.type}
              {item.note ? ` · ${item.note}` : ""}
            </p>
          </div>
          <div className="flex items-center gap-1">
            <Money cents={item.value_cents} className="mr-2 tabular-nums text-sm" />
            <InvestmentDialog
              item={item}
              trigger={
                <Button variant="ghost" size="icon" aria-label="Edit">
                  <Pencil className="size-4" />
                </Button>
              }
            />
            <DeleteButton onDelete={() => deleteInvestmentAction(item.id)} />
          </div>
        </li>
      ))}
    </ul>
  );
}

export function DebtDialog({
  item,
  trigger,
}: {
  item?: Debt;
  trigger?: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [formKey, setFormKey] = useState(0);
  const [kind, setKind] = useState<DebtKind>(item?.kind ?? "loan");
  const action = item ? updateDebtAction.bind(null, item.id) : createDebtAction;
  const [state, formAction, pending] = useActionState<ActionResult | null, FormData>(
    action,
    null
  );
  useActionToast(state, () => setOpen(false));

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (next) {
          setKind(item?.kind ?? "loan");
          setFormKey((k) => k + 1);
        }
      }}
    >
      {trigger ? (
        <span className="inline-flex" onClick={() => setOpen(true)}>
          {trigger}
        </span>
      ) : (
        <Button size="sm" type="button" onClick={() => setOpen(true)}>
          <Plus className="size-4" />
          Add loan
        </Button>
      )}
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{item ? "Edit loan" : "Add loan"}</DialogTitle>
          <DialogDescription>
            Leftover principal — student loans, personal loans, not credit cards.
          </DialogDescription>
        </DialogHeader>
        <form key={formKey} action={formAction} className="space-y-4">
          <FormSelect
            id="debt-kind"
            label="Type"
            value={kind}
            onValueChange={(value) => setKind(value as DebtKind)}
            options={DEBT_KIND_OPTIONS}
          />
          <input type="hidden" name="kind" value={kind} />
          <div className="space-y-2">
            <Label htmlFor="name">Name</Label>
            <Input id="name" name="name" required defaultValue={item?.name ?? ""} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="balance">Remaining balance</Label>
            <Input
              id="balance"
              name="balance"
              type="number"
              step="0.01"
              min="0.01"
              required
              defaultValue={item ? centsToDollars(item.balance_cents) : ""}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="interest_rate">Interest %</Label>
            <Input
              id="interest_rate"
              name="interest_rate"
              type="number"
              step="0.01"
              min="0"
              defaultValue={item?.interest_rate ?? ""}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label htmlFor="due_day">Due day</Label>
              <Input
                id="due_day"
                name="due_day"
                type="number"
                min="1"
                max="31"
                defaultValue={item?.due_day ?? ""}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="min_payment">Min payment</Label>
              <Input
                id="min_payment"
                name="min_payment"
                type="number"
                step="0.01"
                min="0"
                defaultValue={
                  item?.min_payment_cents != null
                    ? centsToDollars(item.min_payment_cents)
                    : ""
                }
              />
            </div>
          </div>
          <Button type="submit" className="w-full" disabled={pending}>
            {pending ? "Saving…" : "Save"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function BillDialog({
  item,
  trigger,
}: {
  item?: Bill;
  trigger?: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [formKey, setFormKey] = useState(0);
  const [kind, setKind] = useState<BillKind>(item?.kind ?? "subscription");
  const [recurring, setRecurring] = useState(item?.is_recurring ?? true);
  const [paid, setPaid] = useState(item?.is_paid ?? false);
  const action = item ? updateBillAction.bind(null, item.id) : createBillAction;
  const [state, formAction, pending] = useActionState<ActionResult | null, FormData>(
    action,
    null
  );
  useActionToast(state, () => setOpen(false));

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (next) {
          setKind(item?.kind ?? "subscription");
          setRecurring(item?.is_recurring ?? true);
          setPaid(item?.is_paid ?? false);
          setFormKey((k) => k + 1);
        }
      }}
    >
      {trigger ? (
        <span className="inline-flex" onClick={() => setOpen(true)}>
          {trigger}
        </span>
      ) : (
        <Button size="sm" type="button" onClick={() => setOpen(true)}>
          <Plus className="size-4" />
          Add bill
        </Button>
      )}
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{item ? "Edit bill" : "Add bill"}</DialogTitle>
          <DialogDescription>This cycle’s charge — rent, utilities, subscriptions.</DialogDescription>
        </DialogHeader>
        <form key={formKey} action={formAction} className="space-y-4">
          <input type="hidden" name="is_recurring" value={recurring ? "true" : "false"} />
          <input type="hidden" name="is_paid" value={paid ? "true" : "false"} />
          <FormSelect
            id="bill-kind"
            label="Type"
            value={kind}
            onValueChange={(value) => {
              const next = value as BillKind;
              setKind(next);
              setRecurring(next !== "one_off");
            }}
            options={BILL_KIND_OPTIONS}
          />
          <input type="hidden" name="kind" value={kind} />
          <div className="space-y-2">
            <Label htmlFor="name">Name</Label>
            <Input id="name" name="name" required defaultValue={item?.name ?? ""} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="amount">Amount</Label>
            <Input
              id="amount"
              name="amount"
              type="number"
              step="0.01"
              min="0.01"
              required
              defaultValue={item ? centsToDollars(item.amount_cents) : ""}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="due_date">Due date</Label>
            <Input
              id="due_date"
              name="due_date"
              type="date"
              required
              defaultValue={item?.due_date ?? new Date().toISOString().slice(0, 10)}
            />
          </div>
          <div className="flex items-center gap-6">
            <label className="flex items-center gap-2 text-sm">
              <Checkbox
                checked={recurring}
                onCheckedChange={(v) => setRecurring(v === true)}
              />
              Monthly recurring
            </label>
            <label className="flex items-center gap-2 text-sm">
              <Checkbox checked={paid} onCheckedChange={(v) => setPaid(v === true)} />
              Paid
            </label>
          </div>
          <Button type="submit" className="w-full" disabled={pending}>
            {pending ? "Saving…" : "Save"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
