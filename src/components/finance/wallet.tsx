"use client";

import { useActionState, useEffect, useState } from "react";
import { toast } from "sonner";
import { Pencil, Plus, WalletCards } from "lucide-react";
import { useRouter } from "next/navigation";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { FormSheet } from "@/components/ui/form-sheet";
import {
  createAccountAction,
  createTransferAction,
  updateAccountAction,
  deleteAccountAction,
  type ActionResult,
} from "@/lib/actions/finance";
import type { Account, AccountKind, AccountWithBalance, CreditStatement } from "@/types/finance";
import { ACCOUNT_KIND_OPTIONS } from "@/types/finance";
import { ACCOUNT_COLOR_HEX, ACCOUNT_TEMPLATES } from "@/lib/account-presets";
import { centsToDollars, formatShortDate } from "@/lib/money";
import { isCreditAccount, isCreditKind } from "@/lib/accounts";
import { nextUnpaidStatement, statementsByAccount } from "@/lib/credit-statements";
import { Money } from "@/components/providers/preferences";
import { DeleteButton } from "@/components/finance/transactions";
import { FormSelect } from "@/components/finance/choice-field";
import {
  AccountGlyph,
  ColorPicker,
  IconPicker,
} from "@/components/finance/account-icons";
import { cn } from "@/lib/utils";
import Link from "next/link";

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

export function AccountDialog({
  account,
  trigger,
}: {
  account?: Account;
  trigger?: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState(account?.name ?? "");
  const [icon, setIcon] = useState(account?.icon ?? "wallet");
  const [color, setColor] = useState(account?.color ?? ACCOUNT_COLOR_HEX.stone);
  const [kind, setKind] = useState<AccountKind>(account?.account_kind ?? "cash");
  const [formKey, setFormKey] = useState(0);
  const action = account
    ? updateAccountAction.bind(null, account.id)
    : createAccountAction;
  const [state, formAction, pending] = useActionState<ActionResult | null, FormData>(
    action,
    null
  );
  useActionToast(state, () => setOpen(false));

  const credit = isCreditKind(kind);

  function applyTemplate(template: (typeof ACCOUNT_TEMPLATES)[number]) {
    setName(template.name === "Other" ? "" : template.name);
    setIcon(template.icon);
    setColor(template.color);
    setKind(
      template.accountKind ?? (template.name === "Other" ? kind : "cash")
    );
    setFormKey((k) => k + 1);
  }

  return (
    <FormSheet
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (next) {
          setName(account?.name ?? "");
          setIcon(account?.icon ?? "wallet");
          setColor(account?.color ?? ACCOUNT_COLOR_HEX.stone);
          setKind(account?.account_kind ?? "cash");
          setFormKey((k) => k + 1);
        }
      }}
      title={account ? "Edit account" : "New account"}
      description="Name it whatever you use. Type is what matters: cash, credit card, or Pay Later."
      trigger={
        trigger ? (
          <span className="inline-flex" onClick={() => setOpen(true)}>
            {trigger}
          </span>
        ) : (
          <Button size="sm" type="button" onClick={() => setOpen(true)}>
            <Plus className="size-4" />
            Add account
          </Button>
        )
      }
    >
        {!account ? (
          <div className="mb-4 flex flex-wrap gap-1.5">
            {ACCOUNT_TEMPLATES.map((template) => (
              <button
                key={template.name}
                type="button"
                onClick={() => applyTemplate(template)}
                className="rounded-full border border-border bg-muted/40 px-2.5 py-1 text-xs text-muted-foreground transition-colors hover:border-ring hover:text-foreground"
              >
                {template.name}
              </button>
            ))}
          </div>
        ) : null}
        <form key={formKey} action={formAction} className="space-y-4">
          <input type="hidden" name="icon" value={icon} />
          <input type="hidden" name="color" value={color} />
          <input type="hidden" name="account_kind" value={kind} />
          <FormSelect
            id="account-kind"
            label="Type"
            value={kind}
            onValueChange={(value) => setKind(value as AccountKind)}
            options={ACCOUNT_KIND_OPTIONS}
          />
          <div className="space-y-2">
            <Label htmlFor="name">Name</Label>
            <Input
              id="name"
              name="name"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="GCash, Atome, BillEase…"
            />
          </div>
          <div className="space-y-2">
            <Label>Icon</Label>
            <div
              onChange={(e) => {
                const target = e.target as HTMLInputElement;
                if (target.name === "icon_pick") setIcon(target.value);
              }}
            >
              <IconPicker name="icon_pick" value={icon} />
            </div>
          </div>
          <div className="space-y-2">
            <Label>Color</Label>
            <ColorPicker value={color} onChange={setColor} />
          </div>
          {credit ? (
            <>
              <div className="space-y-2">
                <Label htmlFor="credit_limit">Credit limit</Label>
                <Input
                  id="credit_limit"
                  name="credit_limit"
                  type="number"
                  step="0.01"
                  min="0"
                  required
                  defaultValue={
                    account?.credit_limit_cents != null
                      ? centsToDollars(account.credit_limit_cents)
                      : ""
                  }
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="starting_balance">Already owed</Label>
                <Input
                  id="starting_balance"
                  name="starting_balance"
                  type="number"
                  step="0.01"
                  min="0"
                  defaultValue={
                    account ? centsToDollars(account.starting_balance_cents) : "0"
                  }
                />
                <p className="text-xs text-muted-foreground">
                  Opening amount still unpaid. New charges are logged as expenses
                  on this account.
                </p>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="statement_day">Statement day</Label>
                  <Input
                    id="statement_day"
                    name="statement_day"
                    type="number"
                    min="1"
                    max="31"
                    defaultValue={
                      account?.statement_day ?? account?.due_day ?? ""
                    }
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="due_offset_days">Due after (days)</Label>
                  <Input
                    id="due_offset_days"
                    name="due_offset_days"
                    type="number"
                    min="0"
                    defaultValue={
                      account?.due_offset_days ?? (account ? 0 : 15)
                    }
                  />
                </div>
              </div>
              <p className="text-xs text-muted-foreground">
                Billing cut-off, then days until payment is due. Example: 25th,
                due 15 days later.
              </p>
              <div className="space-y-2">
                <Label htmlFor="min_payment">Min payment</Label>
                <Input
                  id="min_payment"
                  name="min_payment"
                  type="number"
                  step="0.01"
                  min="0"
                  defaultValue={
                    account?.min_payment_cents != null
                      ? centsToDollars(account.min_payment_cents)
                      : ""
                  }
                />
              </div>
              {kind === "bnpl" ? (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="installments_remaining">Remaining</Label>
                    <Input
                      id="installments_remaining"
                      name="installments_remaining"
                      type="number"
                      min="0"
                      step="1"
                      defaultValue={account?.installments_remaining ?? ""}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="installments_total">Total payments</Label>
                    <Input
                      id="installments_total"
                      name="installments_total"
                      type="number"
                      min="1"
                      step="1"
                      defaultValue={account?.installments_total ?? ""}
                    />
                  </div>
                </div>
              ) : null}
            </>
          ) : (
            <div className="space-y-2">
              <Label htmlFor="starting_balance">Starting balance</Label>
              <Input
                id="starting_balance"
                name="starting_balance"
                type="number"
                step="0.01"
                min="0"
                defaultValue={
                  account ? centsToDollars(account.starting_balance_cents) : "0"
                }
              />
              <p className="text-xs text-muted-foreground">
                Current balance is this amount plus income minus expenses and
                credit payments.
              </p>
            </div>
          )}
          <Button type="submit" className="w-full" disabled={pending}>
            {pending ? "Saving…" : "Save"}
          </Button>
        </form>
    </FormSheet>
  );
}

export type PayFromAccount = {
  id: string;
  name: string;
  account_kind: AccountKind;
  available_cents?: number;
};

function suggestedPayCents(
  account: AccountWithBalance,
  suggestedCents?: number,
  fromAccount?: PayFromAccount
) {
  let cents =
    suggestedCents != null &&
    suggestedCents > 0 &&
    suggestedCents <= account.owed_cents
      ? suggestedCents
      : account.min_payment_cents != null &&
          account.min_payment_cents > 0 &&
          account.min_payment_cents <= account.owed_cents
        ? account.min_payment_cents
        : account.owed_cents;
  if (
    fromAccount &&
    isCreditAccount(fromAccount) &&
    fromAccount.available_cents != null
  ) {
    cents = Math.min(cents, Math.max(0, fromAccount.available_cents));
  }
  return cents;
}

function defaultPayFromId(sources: PayFromAccount[]) {
  return (
    sources.find((item) => !isCreditAccount(item))?.id ?? sources[0]?.id ?? ""
  );
}

function payFromGroups(sources: PayFromAccount[]) {
  const cash = sources.filter((item) => !isCreditAccount(item));
  const cards = sources.filter((item) => item.account_kind === "credit_card");
  const later = sources.filter((item) => item.account_kind === "bnpl");
  return [
    cash.length
      ? {
          label: "Cash",
          options: cash.map((item) => ({ value: item.id, label: item.name })),
        }
      : null,
    cards.length
      ? {
          label: "Credit cards",
          options: cards.map((item) => ({ value: item.id, label: item.name })),
        }
      : null,
    later.length
      ? {
          label: "Pay later",
          options: later.map((item) => ({ value: item.id, label: item.name })),
        }
      : null,
  ].filter((group): group is NonNullable<typeof group> => group != null);
}

export function PayCreditDialog({
  account,
  payFrom,
  trigger,
  suggestedCents,
  chargeIds,
}: {
  account: AccountWithBalance;
  payFrom: PayFromAccount[];
  trigger?: React.ReactNode;
  suggestedCents?: number;
  chargeIds?: string[];
}) {
  const sources = payFrom.filter((item) => item.id !== account.id);
  const [open, setOpen] = useState(false);
  const [formKey, setFormKey] = useState(0);
  const [fromId, setFromId] = useState(defaultPayFromId(sources));
  const [amount, setAmount] = useState("");
  const [state, formAction, pending] = useActionState<ActionResult | null, FormData>(
    createTransferAction,
    null
  );
  useActionToast(state, () => setOpen(false));

  const fromAccount = sources.find((item) => item.id === fromId);

  function prepareForm() {
    const nextFromId = defaultPayFromId(sources);
    const nextFrom = sources.find((item) => item.id === nextFromId);
    setFromId(nextFromId);
    setAmount(
      String(centsToDollars(suggestedPayCents(account, suggestedCents, nextFrom)))
    );
    setFormKey((k) => k + 1);
  }

  function openDialog() {
    prepareForm();
    setOpen(true);
  }

  return (
    <FormSheet
      open={open}
      onOpenChange={(next) => {
        if (next) prepareForm();
        setOpen(next);
      }}
      title={`Pay ${account.name}`}
      description="Pays this line from cash or another credit line. Does not add another expense — the swipe already counted."
      trigger={
        trigger ? (
          <span className="inline-flex" onClick={openDialog}>
            {trigger}
          </span>
        ) : (
          <Button size="sm" type="button" variant="outline" onClick={openDialog}>
            Pay
          </Button>
        )
      }
    >
        {!open ? null : sources.length === 0 ? (
          <p className="text-sm leading-relaxed text-muted-foreground">
            Add a cash wallet or another credit line first, then pay from there.
          </p>
        ) : account.owed_cents <= 0 ? (
          <p className="text-sm leading-relaxed text-muted-foreground">This line is paid up.</p>
        ) : (
          <form key={formKey} action={formAction} className="space-y-4">
            <input type="hidden" name="to_account_id" value={account.id} />
            <input type="hidden" name="from_account_id" value={fromId} />
            <input
              type="hidden"
              name="charge_ids"
              value={(chargeIds ?? []).join(",")}
            />
            <div className="space-y-2">
              <FormSelect
                id="from_account_id_select"
                label="Pay from"
                value={fromId}
                onValueChange={(nextId) => {
                  setFromId(nextId);
                  const nextFrom = sources.find((item) => item.id === nextId);
                  if (
                    nextFrom &&
                    isCreditAccount(nextFrom) &&
                    nextFrom.available_cents != null
                  ) {
                    const max = centsToDollars(nextFrom.available_cents);
                    if (Number(amount) > max) setAmount(String(max));
                  }
                }}
                groups={payFromGroups(sources)}
              />
              {fromAccount && isCreditAccount(fromAccount) ? (
                <p className="text-xs text-muted-foreground">
                  Posts a charge on {fromAccount.name}
                  {fromAccount.available_cents != null ? (
                    <>
                      {" "}
                      · <Money cents={fromAccount.available_cents} /> available
                    </>
                  ) : null}
                </p>
              ) : null}
            </div>
            <div className="space-y-2">
              <Label htmlFor="amount">Amount</Label>
              <Input
                id="amount"
                name="amount"
                type="number"
                step="0.01"
                min="0.01"
                max={
                  fromAccount &&
                  isCreditAccount(fromAccount) &&
                  fromAccount.available_cents != null
                    ? centsToDollars(fromAccount.available_cents)
                    : undefined
                }
                required
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
              />
              <p className="text-xs text-muted-foreground">
                {suggestedCents != null && suggestedCents > 0 ? (
                  <>
                    {chargeIds && chargeIds.length > 0
                      ? "Selected charges "
                      : "This cycle "}
                    <Money cents={suggestedCents} /> · owed{" "}
                    <Money cents={account.owed_cents} />
                  </>
                ) : (
                  <>
                    Owed <Money cents={account.owed_cents} />
                  </>
                )}
              </p>
            </div>
            <div className="space-y-2">
              <Label htmlFor="date">Date</Label>
              <Input
                id="date"
                name="date"
                type="date"
                required
                defaultValue={new Date().toISOString().slice(0, 10)}
              />
            </div>
            <Button type="submit" className="w-full" disabled={pending}>
              {pending ? "Saving…" : "Pay"}
            </Button>
          </form>
        )}
    </FormSheet>
  );
}

export function WalletCard({
  account,
  payFrom = [],
  editable = true,
  statement = null,
}: {
  account: AccountWithBalance;
  payFrom?: PayFromAccount[];
  editable?: boolean;
  statement?: CreditStatement | null;
}) {
  const credit = isCreditAccount(account);
  return (
    <div className="group relative overflow-hidden rounded-2xl bg-card p-4 ring-1 ring-foreground/8 transition-colors hover:ring-foreground/16">
      <Link
        href={`/wallet/${account.id}`}
        className="absolute inset-0"
        aria-label={`View ${account.name} transactions`}
      />
      <div className="pointer-events-none relative">
        <div className="flex items-start justify-between gap-3">
          <AccountGlyph icon={account.icon} color={account.color} />
          {editable ? (
            <div className="pointer-events-auto flex opacity-100 lg:opacity-0 lg:group-hover:opacity-100">
              {credit ? (
                <PayCreditDialog
                  account={account}
                  payFrom={payFrom}
                  suggestedCents={statement?.remaining_cents}
                  trigger={
                    <Button variant="ghost" size="sm" className="h-7 px-2 text-xs">
                      Pay
                    </Button>
                  }
                />
              ) : null}
              <AccountDialog
                account={account}
                trigger={
                  <Button variant="ghost" size="icon-sm" aria-label="Edit account">
                    <Pencil className="size-3.5" />
                  </Button>
                }
              />
              <DeleteButton onDelete={() => deleteAccountAction(account.id)} />
            </div>
          ) : null}
        </div>
        <p className="mt-4 text-sm text-muted-foreground">{account.name}</p>
        {credit ? (
          <>
            <p className="mt-0.5 font-heading text-xl tabular-nums tracking-tight">
              <Money cents={account.available_cents} />
            </p>
            <p className="mt-1 text-sm text-muted-foreground">
              available · owed{" "}
              <span className="text-destructive">
                <Money cents={account.owed_cents} />
              </span>{" "}
              · limit <Money cents={account.credit_limit_cents ?? 0} />
            </p>
            {statement ? (
              <p className="mt-1 text-sm text-muted-foreground">
                {statement.status === "open" ? "Pay early" : "Statement"} · due{" "}
                {formatShortDate(statement.due_date)} ·{" "}
                <Money cents={statement.remaining_cents} />
              </p>
            ) : null}
          </>
        ) : (
          <p
            className={cn(
              "mt-0.5 font-heading text-xl tabular-nums tracking-tight",
              account.balance_cents < 0 && "text-destructive"
            )}
          >
            <Money cents={account.balance_cents} />
          </p>
        )}
      </div>
    </div>
  );
}

export function WalletGrid({
  accounts,
  statements = [],
  emptyHref = "/wallet",
}: {
  accounts: AccountWithBalance[];
  statements?: CreditStatement[];
  emptyHref?: string;
}) {
  const cash = accounts.filter((account) => !isCreditAccount(account));
  const credit = accounts.filter(isCreditAccount);
  const byAccount = statementsByAccount(statements);

  if (accounts.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-border px-5 py-8">
        <WalletCards className="mb-3 size-5 text-muted-foreground" />
        <p className="font-heading text-lg">No wallets yet</p>
        <p className="mt-1 max-w-md text-sm text-muted-foreground">
          Add cash, GCash, a bank, a credit card, or Pay Later.
        </p>
        <div className="mt-4">
          {emptyHref === "/wallet" ? (
            <AccountDialog />
          ) : (
            <Link
              href={emptyHref}
              className={cn(buttonVariants({ size: "sm" }))}
            >
              Open wallet
            </Link>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {cash.length > 0 ? (
        <div>
          {credit.length > 0 ? (
            <h3 className="mb-3 text-xs font-medium uppercase tracking-wide text-muted-foreground">
              Cash
            </h3>
          ) : null}
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {cash.map((account) => (
              <WalletCard key={account.id} account={account} payFrom={accounts} />
            ))}
          </div>
        </div>
      ) : null}
      {credit.length > 0 ? (
        <div>
          <h3 className="mb-3 text-xs font-medium uppercase tracking-wide text-muted-foreground">
            Credit
          </h3>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {credit.map((account) => (
              <WalletCard
                key={account.id}
                account={account}
                payFrom={accounts}
                statement={nextUnpaidStatement(byAccount.get(account.id) ?? []) ?? null}
              />
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}

export function WalletAccountActions({
  account,
  payFrom,
  statement = null,
}: {
  account: AccountWithBalance;
  payFrom: PayFromAccount[];
  statement?: CreditStatement | null;
}) {
  const router = useRouter();
  const credit = isCreditAccount(account);

  return (
    <div className="flex flex-wrap gap-2">
      {credit ? (
        <PayCreditDialog
          account={account}
          payFrom={payFrom}
          suggestedCents={statement?.remaining_cents}
        />
      ) : null}
      <AccountDialog
        account={account}
        trigger={
          <Button size="sm" variant="outline">
            <Pencil className="size-4" />
            Edit
          </Button>
        }
      />
      <DeleteButton
        label="Delete account"
        onDelete={async () => {
          const result = await deleteAccountAction(account.id);
          if (result.ok) router.push("/wallet");
          return result;
        }}
      />
    </div>
  );
}

