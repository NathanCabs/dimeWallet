"use client";

import { useActionState, useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  createExpenseAction,
  createIncomeAction,
  updateExpenseAction,
  updateIncomeAction,
  deleteExpenseAction,
  deleteIncomeAction,
  type ActionResult,
} from "@/lib/actions/finance";
import { EXPENSE_CATEGORIES, INCOME_SOURCES, type Expense, type Income } from "@/types/finance";
import { centsToDollars } from "@/lib/money";
import { isCreditAccount } from "@/lib/accounts";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { Money, usePreferences } from "@/components/providers/preferences";
import { ChoiceField, FormSelect } from "@/components/finance/choice-field";

function AccountSelect({
  defaultValue,
  cashOnly = false,
}: {
  defaultValue?: string | null;
  cashOnly?: boolean;
}) {
  const { accounts } = usePreferences();
  const [value, setValue] = useState(defaultValue ?? "");
  const cash = accounts.filter((account) => !isCreditAccount(account));
  const credit = accounts.filter(isCreditAccount);
  const visible = cashOnly ? cash : accounts;
  if (visible.length === 0) return null;

  const none = { value: "__none__", label: "None" };
  const cashOptions = cash.map((account) => ({
    value: account.id,
    label: account.name,
  }));
  const creditOptions = credit.map((account) => ({
    value: account.id,
    label: account.name,
  }));
  const grouped = !cashOnly && creditOptions.length > 0;

  return (
    <>
      <FormSelect
        id="account_id"
        label={cashOnly ? "Account" : "Paid with"}
        value={value || "__none__"}
        onValueChange={(next) => setValue(next === "__none__" ? "" : next)}
        options={
          grouped
            ? undefined
            : [none, ...(cashOnly ? cashOptions : [...cashOptions, ...creditOptions])]
        }
        groups={
          grouped
            ? [
                { label: "Cash", options: [none, ...cashOptions] },
                { label: "Charge to", options: creditOptions },
              ]
            : undefined
        }
      />
      <input type="hidden" name="account_id" value={value} />
    </>
  );
}

function accountName(
  accounts: { id: string; name: string }[],
  accountId: string | null
) {
  if (!accountId) return null;
  return accounts.find((a) => a.id === accountId)?.name ?? null;
}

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

export function ExpenseDialog({
  expense,
  trigger,
}: {
  expense?: Expense;
  trigger?: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [formKey, setFormKey] = useState(0);
  const action = expense
    ? updateExpenseAction.bind(null, expense.id)
    : createExpenseAction;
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
          Add expense
        </Button>
      )}
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{expense ? "Edit expense" : "Add expense"}</DialogTitle>
        </DialogHeader>
        <form key={formKey} action={formAction} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="amount">Amount</Label>
            <Input
              id="amount"
              name="amount"
              type="number"
              step="0.01"
              min="0.01"
              required
              defaultValue={expense ? centsToDollars(expense.amount_cents) : ""}
              placeholder="0.00"
            />
          </div>
          <ChoiceField
            id="category"
            name="category"
            label="Category"
            options={EXPENSE_CATEGORIES}
            defaultValue={expense?.category ?? "Food"}
          />
          <AccountSelect defaultValue={expense?.account_id} />
          <div className="space-y-2">
            <Label htmlFor="date">Date</Label>
            <Input
              id="date"
              name="date"
              type="date"
              required
              defaultValue={expense?.date ?? new Date().toISOString().slice(0, 10)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="note">Note</Label>
            <Textarea
              id="note"
              name="note"
              rows={2}
              defaultValue={expense?.note ?? ""}
              placeholder="Optional"
            />
          </div>
          <Button type="submit" className="w-full" disabled={pending}>
            {pending ? "Saving…" : "Save"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function IncomeDialog({
  income,
  trigger,
}: {
  income?: Income;
  trigger?: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [formKey, setFormKey] = useState(0);
  const action = income
    ? updateIncomeAction.bind(null, income.id)
    : createIncomeAction;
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
          Add income
        </Button>
      )}
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{income ? "Edit income" : "Add income"}</DialogTitle>
        </DialogHeader>
        <form key={formKey} action={formAction} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="amount">Amount</Label>
            <Input
              id="amount"
              name="amount"
              type="number"
              step="0.01"
              min="0.01"
              required
              defaultValue={income ? centsToDollars(income.amount_cents) : ""}
              placeholder="0.00"
            />
          </div>
          <ChoiceField
            id="source"
            name="source"
            label="Source"
            options={INCOME_SOURCES}
            defaultValue={income?.source ?? "Salary"}
          />
          <AccountSelect defaultValue={income?.account_id} cashOnly />
          <div className="space-y-2">
            <Label htmlFor="date">Date</Label>
            <Input
              id="date"
              name="date"
              type="date"
              required
              defaultValue={income?.date ?? new Date().toISOString().slice(0, 10)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="note">Note</Label>
            <Textarea
              id="note"
              name="note"
              rows={2}
              defaultValue={income?.note ?? ""}
              placeholder="Optional"
            />
          </div>
          <Button type="submit" className="w-full" disabled={pending}>
            {pending ? "Saving…" : "Save"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function DeleteButton({
  onDelete,
  label = "Delete",
}: {
  onDelete: () => Promise<ActionResult>;
  label?: string;
}) {
  const [pending, setPending] = useState(false);
  return (
    <Button
      type="button"
      variant="ghost"
      size="icon-sm"
      aria-label={label}
      disabled={pending}
      onClick={async () => {
        if (!confirm("Delete this item?")) return;
        setPending(true);
        const result = await onDelete();
        setPending(false);
        if (result.ok) toast.success("Deleted");
        else toast.error(result.error);
      }}
    >
      <Trash2 className="size-4 text-muted-foreground" />
    </Button>
  );
}

export function ExpenseList({ expenses }: { expenses: Expense[] }) {
  const { accounts } = usePreferences();
  return (
    <ul className="divide-y divide-border rounded-2xl bg-card px-4 ring-1 ring-foreground/8">
      {expenses.map((item, i) => {
        const wallet = accountName(accounts, item.account_id);
        return (
        <li
          key={item.id}
          className="animate-list-item flex items-center justify-between gap-3 py-3"
          style={{ animationDelay: `${i * 40}ms` }}
        >
          <div className="min-w-0">
            <p className="truncate text-sm font-medium">{item.category}</p>
            <p className="truncate text-xs text-muted-foreground">
              {item.date}
              {wallet ? ` · ${wallet}` : ""}
              {item.note ? ` · ${item.note}` : ""}
            </p>
          </div>
          <div className="flex items-center gap-1">
            <Money cents={item.amount_cents} className="mr-2 tabular-nums text-sm" />
            <ExpenseDialog
              expense={item}
              trigger={
                <Button variant="ghost" size="icon-sm" aria-label="Edit">
                  <Pencil className="size-4" />
                </Button>
              }
            />
            <DeleteButton onDelete={() => deleteExpenseAction(item.id)} />
          </div>
        </li>
        );
      })}
    </ul>
  );
}

export function IncomeList({ items }: { items: Income[] }) {
  const { accounts } = usePreferences();
  return (
    <ul className="divide-y divide-border rounded-2xl bg-card px-4 ring-1 ring-foreground/8">
      {items.map((item, i) => {
        const wallet = accountName(accounts, item.account_id);
        return (
        <li
          key={item.id}
          className="animate-list-item flex items-center justify-between gap-3 py-3"
          style={{ animationDelay: `${i * 40}ms` }}
        >
          <div className="min-w-0">
            <p className="truncate text-sm font-medium">{item.source}</p>
            <p className="truncate text-xs text-muted-foreground">
              {item.date}
              {wallet ? ` · ${wallet}` : ""}
              {item.note ? ` · ${item.note}` : ""}
            </p>
          </div>
          <div className="flex items-center gap-1">
            <Money cents={item.amount_cents} className="mr-2 tabular-nums text-sm text-primary" />
            <IncomeDialog
              income={item}
              trigger={
                <Button variant="ghost" size="icon-sm" aria-label="Edit">
                  <Pencil className="size-4" />
                </Button>
              }
            />
            <DeleteButton onDelete={() => deleteIncomeAction(item.id)} />
          </div>
        </li>
        );
      })}
    </ul>
  );
}
