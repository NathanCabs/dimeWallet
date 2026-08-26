"use client";

import { useActionState, useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { FormSheet } from "@/components/ui/form-sheet";
import {
  createExpenseAction,
  createIncomeAction,
  updateExpenseAction,
  updateIncomeAction,
  deleteExpenseAction,
  deleteIncomeAction,
  type ActionResult,
} from "@/lib/actions/finance";
import { EXPENSE_CATEGORIES, INCOME_SOURCES, type AccountActivityItem, type Bill, type Expense, type Income } from "@/types/finance";
import { centsToDollars, formatDayHeading, formatShortDate } from "@/lib/money";
import { isCreditAccount } from "@/lib/accounts";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { Money, usePreferences } from "@/components/providers/preferences";
import { ChoiceField, FormSelect } from "@/components/finance/choice-field";

function AccountSelect({
  value,
  onValueChange,
  cashOnly = false,
  error,
}: {
  value: string;
  onValueChange: (id: string) => void;
  cashOnly?: boolean;
  error?: string;
}) {
  const { accounts } = usePreferences();
  const cash = accounts.filter((account) => !isCreditAccount(account));
  const credit = accounts.filter(isCreditAccount);
  const visible = cashOnly ? cash : accounts;
  if (visible.length === 0) {
    return (
      <>
        <p className="text-sm text-destructive" role="alert">
          Add a wallet first, then pick it here.
        </p>
        <input type="hidden" name="account_id" value="" />
      </>
    );
  }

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
        value={value || null}
        onValueChange={(next) => onValueChange(next === "__none__" ? "" : next)}
        placeholder="Choose account"
        error={error}
        options={
          grouped
            ? undefined
            : cashOnly
              ? cashOptions
              : [...cashOptions, ...creditOptions]
        }
        groups={
          grouped
            ? [
                { label: "Cash", options: cashOptions },
                { label: "Charge to", options: creditOptions },
              ]
            : undefined
        }
      />
      <input type="hidden" name="account_id" value={value} />
    </>
  );
}

function categoryForBill(bill: Bill) {
  if (bill.kind === "utility") return "Utilities";
  if (bill.kind === "rent") return "Housing";
  if (bill.kind === "subscription") return "Entertainment";
  return "Other";
}

function BillSelect({
  linkedBillId,
  onSelect,
}: {
  linkedBillId?: string | null;
  onSelect: (bill: Bill | null) => void;
}) {
  const { bills, format } = usePreferences();
  const [value, setValue] = useState(linkedBillId ?? "");
  const choices = bills.filter(
    (bill) => !bill.is_paid || bill.id === linkedBillId
  );
  if (choices.length === 0) return null;

  return (
    <div className="space-y-2">
      <FormSelect
        id="bill_id"
        label="Bill"
        value={value || null}
        placeholder="Optional — mark a bill paid"
        onValueChange={(next) => {
          const id = next === "__none__" ? "" : next;
          setValue(id);
          onSelect(choices.find((bill) => bill.id === id) ?? null);
        }}
        options={[
          { value: "__none__", label: "None" },
          ...choices.map((bill) => ({
            value: bill.id,
            label: `${bill.name} · ${format(bill.amount_cents)} · ${formatShortDate(bill.due_date)}`,
          })),
        ]}
      />
      <input type="hidden" name="bill_id" value={value} />
      <p className="text-xs text-muted-foreground">
        Optional. Marks that bill paid in Payables so you don't have to tick it there.
      </p>
    </div>
  );
}

function accountName(
  accounts: { id: string; name: string }[],
  accountId: string | null
) {
  if (!accountId) return null;
  return accounts.find((a) => a.id === accountId)?.name ?? null;
}

function initialAccountId(
  accounts: { id: string }[],
  preferred?: string | null
) {
  if (preferred && accounts.some((account) => account.id === preferred)) {
    return preferred;
  }
  return "";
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
  defaultAccountId,
  defaultDate,
}: {
  expense?: Expense;
  trigger?: React.ReactNode;
  defaultAccountId?: string | null;
  defaultDate?: string;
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
    <FormSheet
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (next) setFormKey((k) => k + 1);
      }}
      title={expense ? "Edit expense" : "Add expense"}
      trigger={
        trigger ? (
          <span className="inline-flex" onClick={() => setOpen(true)}>
            {trigger}
          </span>
        ) : (
          <Button size="sm" type="button" onClick={() => setOpen(true)}>
            <Plus className="size-4" />
            Add expense
          </Button>
        )
      }
    >
        <ExpenseForm
          key={formKey}
          expense={expense}
          defaultAccountId={defaultAccountId}
          defaultDate={defaultDate}
          formAction={formAction}
          pending={pending}
        />
    </FormSheet>
  );
}

function ExpenseForm({
  expense,
  defaultAccountId,
  defaultDate,
  formAction,
  pending,
}: {
  expense?: Expense;
  defaultAccountId?: string | null;
  defaultDate?: string;
  formAction: (payload: FormData) => void;
  pending: boolean;
}) {
  const { accounts } = usePreferences();
  const [accountId, setAccountId] = useState(() =>
    initialAccountId(accounts, expense?.account_id ?? defaultAccountId)
  );
  const [accountError, setAccountError] = useState("");
  const [amount, setAmount] = useState(
    expense ? String(centsToDollars(expense.amount_cents)) : ""
  );
  const [note, setNote] = useState(expense?.note ?? "");
  const [category, setCategory] = useState(expense?.category ?? "Food");
  const [categoryKey, setCategoryKey] = useState(0);

  return (
        <form
          action={formAction}
          className="space-y-4"
          onSubmit={(event) => {
            if (accountId) {
              setAccountError("");
              return;
            }
            event.preventDefault();
            setAccountError("Pick an account");
          }}
        >
          <div className="space-y-2">
            <Label htmlFor="amount">Amount</Label>
            <Input
              id="amount"
              name="amount"
              type="number"
              step="0.01"
              min="0.01"
              required
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="0.00"
            />
          </div>
          <ChoiceField
            key={categoryKey}
            id="category"
            name="category"
            label="Category"
            options={EXPENSE_CATEGORIES}
            defaultValue={category}
          />
          <AccountSelect
            value={accountId}
            onValueChange={(id) => {
              setAccountId(id);
              if (id) setAccountError("");
            }}
            error={accountError}
          />
          <BillSelect
            linkedBillId={expense?.bill_id}
            onSelect={(bill) => {
              if (!bill) return;
              setAmount(String(centsToDollars(bill.amount_cents)));
              setNote(bill.name);
              setCategory(categoryForBill(bill));
              setCategoryKey((key) => key + 1);
            }}
          />
          <div className="space-y-2">
            <Label htmlFor="date">Date</Label>
            <Input
              id="date"
              name="date"
              type="date"
              required
              defaultValue={
                expense?.date ??
                defaultDate ??
                new Date().toISOString().slice(0, 10)
              }
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="note">Note</Label>
            <Textarea
              id="note"
              name="note"
              rows={2}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Optional"
            />
          </div>
          <Button type="submit" className="w-full" disabled={pending}>
            {pending ? "Saving…" : "Save"}
          </Button>
        </form>
  );
}

export function IncomeDialog({
  income,
  trigger,
  defaultAccountId,
  defaultDate,
}: {
  income?: Income;
  trigger?: React.ReactNode;
  defaultAccountId?: string | null;
  defaultDate?: string;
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
    <FormSheet
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (next) setFormKey((k) => k + 1);
      }}
      title={income ? "Edit income" : "Add income"}
      trigger={
        trigger ? (
          <span className="inline-flex" onClick={() => setOpen(true)}>
            {trigger}
          </span>
        ) : (
          <Button size="sm" type="button" onClick={() => setOpen(true)}>
            <Plus className="size-4" />
            Add income
          </Button>
        )
      }
    >
        <IncomeForm
          key={formKey}
          income={income}
          defaultAccountId={defaultAccountId}
          defaultDate={defaultDate}
          formAction={formAction}
          pending={pending}
        />
    </FormSheet>
  );
}

function IncomeForm({
  income,
  defaultAccountId,
  defaultDate,
  formAction,
  pending,
}: {
  income?: Income;
  defaultAccountId?: string | null;
  defaultDate?: string;
  formAction: (payload: FormData) => void;
  pending: boolean;
}) {
  const { accounts } = usePreferences();
  const cash = accounts.filter((account) => !isCreditAccount(account));
  const [accountId, setAccountId] = useState(() =>
    initialAccountId(cash, income?.account_id ?? defaultAccountId)
  );
  const [accountError, setAccountError] = useState("");

  return (
        <form
          action={formAction}
          className="space-y-4"
          onSubmit={(event) => {
            if (accountId) {
              setAccountError("");
              return;
            }
            event.preventDefault();
            setAccountError("Pick an account");
          }}
        >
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
          <AccountSelect
            value={accountId}
            onValueChange={(id) => {
              setAccountId(id);
              if (id) setAccountError("");
            }}
            cashOnly
            error={accountError}
          />
          <div className="space-y-2">
            <Label htmlFor="date">Date</Label>
            <Input
              id="date"
              name="date"
              type="date"
              required
              defaultValue={
                income?.date ??
                defaultDate ??
                new Date().toISOString().slice(0, 10)
              }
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

export function ExpenseList({
  expenses,
  hideDate = false,
}: {
  expenses: Expense[];
  hideDate?: boolean;
}) {
  const { accounts, bills } = usePreferences();
  return (
    <ul className="divide-y divide-border rounded-2xl bg-card px-3 ring-1 ring-foreground/8 sm:px-4">
      {expenses.map((item, i) => {
        const wallet = accountName(accounts, item.account_id);
        const bill = bills.find((entry) => entry.id === item.bill_id)?.name;
        const detail = [
          hideDate ? null : item.date,
          wallet,
          bill,
          item.note && item.note !== bill ? item.note : null,
        ]
          .filter(Boolean)
          .join(" · ");
        return (
        <li
          key={item.id}
          className="animate-list-item flex items-center justify-between gap-2 py-3.5 sm:gap-3"
          style={{ animationDelay: `${i * 40}ms` }}
        >
          <div className="min-w-0">
            <p className="truncate text-sm font-medium">{item.category}</p>
            {detail ? (
              <p className="truncate text-sm text-muted-foreground">{detail}</p>
            ) : null}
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

export function GroupedExpenseList({ expenses }: { expenses: Expense[] }) {
  const groups: { date: string; items: Expense[]; total: number }[] = [];
  for (const item of expenses) {
    const last = groups[groups.length - 1];
    if (last && last.date === item.date) {
      last.items.push(item);
      last.total += item.amount_cents;
    } else {
      groups.push({ date: item.date, items: [item], total: item.amount_cents });
    }
  }

  return (
    <div className="space-y-6">
      {groups.map((group) => (
        <section key={group.date}>
          <div className="mb-2 flex items-baseline justify-between gap-3 px-1">
            <h2 className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              {formatDayHeading(group.date)}
            </h2>
            <span className="tabular-nums text-xs text-muted-foreground">
              <Money cents={group.total} />
            </span>
          </div>
          <ExpenseList expenses={group.items} hideDate />
        </section>
      ))}
    </div>
  );
}

export function IncomeList({ items }: { items: Income[] }) {
  const { accounts } = usePreferences();
  return (
    <ul className="divide-y divide-border rounded-2xl bg-card px-3 ring-1 ring-foreground/8 sm:px-4">
      {items.map((item, i) => {
        const wallet = accountName(accounts, item.account_id);
        return (
        <li
          key={item.id}
          className="animate-list-item flex items-center justify-between gap-2 py-3.5 sm:gap-3"
          style={{ animationDelay: `${i * 40}ms` }}
        >
          <div className="min-w-0">
            <p className="truncate text-sm font-medium">{item.source}</p>
            <p className="truncate text-sm text-muted-foreground">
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

export function AccountActivityList({ items }: { items: AccountActivityItem[] }) {
  const groups: { date: string; items: AccountActivityItem[] }[] = [];
  for (const item of items) {
    const last = groups[groups.length - 1];
    if (last && last.date === item.date) {
      last.items.push(item);
    } else {
      groups.push({ date: item.date, items: [item] });
    }
  }

  return (
    <div className="space-y-6">
      {groups.map((group) => (
        <section key={group.date}>
          <h2 className="mb-2 px-1 text-xs font-medium uppercase tracking-wide text-muted-foreground">
            {formatDayHeading(group.date)}
          </h2>
          <ul className="divide-y divide-border rounded-2xl bg-card px-3 ring-1 ring-foreground/8 sm:px-4">
            {group.items.map((item, i) => {
              const inflow =
                item.kind === "income" || item.kind === "transfer_in";
              const kindLabel =
                item.kind === "expense"
                  ? "Expense"
                  : item.kind === "income"
                    ? "Income"
                    : "Payment";
              return (
                <li
                  key={`${item.kind}-${item.id}`}
                  className="animate-list-item flex items-center justify-between gap-2 py-3.5 sm:gap-3"
                  style={{ animationDelay: `${i * 40}ms` }}
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{item.title}</p>
                    <p className="truncate text-sm text-muted-foreground">
                      {kindLabel}
                      {item.note ? ` · ${item.note}` : ""}
                    </p>
                  </div>
                  <div className="flex items-center gap-1">
                    <Money
                      cents={item.amount_cents}
                      className={
                        inflow
                          ? "mr-2 tabular-nums text-sm text-primary"
                          : "mr-2 tabular-nums text-sm"
                      }
                    />
                    {item.expense ? (
                      <>
                        <ExpenseDialog
                          expense={item.expense}
                          trigger={
                            <Button variant="ghost" size="icon-sm" aria-label="Edit">
                              <Pencil className="size-4" />
                            </Button>
                          }
                        />
                        <DeleteButton
                          onDelete={() => deleteExpenseAction(item.expense!.id)}
                        />
                      </>
                    ) : item.income ? (
                      <>
                        <IncomeDialog
                          income={item.income}
                          trigger={
                            <Button variant="ghost" size="icon-sm" aria-label="Edit">
                              <Pencil className="size-4" />
                            </Button>
                          }
                        />
                        <DeleteButton
                          onDelete={() => deleteIncomeAction(item.income!.id)}
                        />
                      </>
                    ) : null}
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}
