"use client";

import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { format } from "date-fns";
import { ChevronDown, Pencil } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { BillDialog, DebtDialog } from "@/components/finance/holdings";
import { DeleteButton } from "@/components/finance/transactions";
import { PayCreditDialog } from "@/components/finance/wallet";
import { Money, usePreferences } from "@/components/providers/preferences";
import {
  deleteBillAction,
  deleteDebtAction,
  toggleBillPaidAction,
} from "@/lib/actions/finance";
import { formatDueDay, formatShortDate } from "@/lib/money";
import { cn } from "@/lib/utils";
import {
  ACCOUNT_KIND_LABELS,
  DEBT_KIND_LABELS,
  type Bill,
  type CreditStatement,
  type Debt,
  type DueItem,
} from "@/types/finance";
import { isCreditAccount } from "@/lib/accounts";

function PaidCheckbox({ bill }: { bill: Bill }) {
  const [pending, setPending] = useState(false);

  return (
    <Checkbox
      checked={bill.is_paid}
      disabled={pending}
      aria-label={bill.is_paid ? `Mark ${bill.name} unpaid` : `Mark ${bill.name} paid`}
      onCheckedChange={async (value) => {
        const next = value === true;
        if (next === bill.is_paid) return;
        setPending(true);
        const result = await toggleBillPaidAction(bill.id, next);
        setPending(false);
        if (result.ok) toast.success(next ? "Marked paid" : "Marked unpaid");
        else toast.error(result.error);
      }}
    />
  );
}

function RowShell({
  leading,
  name,
  detail,
  detailClassName,
  cents,
  centsClassName,
  actions,
  delay,
  muted,
}: {
  leading?: React.ReactNode;
  name: string;
  detail?: string;
  detailClassName?: string;
  cents: number;
  centsClassName?: string;
  actions: React.ReactNode;
  delay: number;
  muted?: boolean;
}) {
  return (
    <li
      className="animate-list-item flex items-center gap-3 py-3"
      style={{ animationDelay: `${delay}ms` }}
    >
      {leading ?? <span className="size-4 shrink-0" aria-hidden />}
      <div className="min-w-0 flex-1">
        <p
          className={cn(
            "truncate text-sm font-medium",
            muted && "text-muted-foreground line-through"
          )}
        >
          {name}
        </p>
        {detail ? (
          <p className={cn("truncate text-xs text-muted-foreground", detailClassName)}>
            {detail}
          </p>
        ) : null}
      </div>
      <Money
        cents={cents}
        className={cn(
          "shrink-0 tabular-nums text-sm",
          muted && "text-muted-foreground",
          centsClassName
        )}
      />
      <div className="flex items-center">{actions}</div>
    </li>
  );
}

function BillActions({ item }: { item: Bill }) {
  return (
    <>
      <BillDialog
        item={item}
        trigger={
          <Button variant="ghost" size="icon-sm" aria-label="Edit">
            <Pencil className="size-4" />
          </Button>
        }
      />
      <DeleteButton onDelete={() => deleteBillAction(item.id)} />
    </>
  );
}

function billDetail(item: Bill, dueDate = item.due_date) {
  return [formatShortDate(dueDate), item.is_recurring ? "monthly" : null]
    .filter(Boolean)
    .join(" · ");
}

function creditDetail(statement: CreditStatement, dueDate: string) {
  const kind = ACCOUNT_KIND_LABELS[statement.account.account_kind];
  if (statement.status === "paid") {
    return `${formatShortDate(dueDate)} · ${kind} · paid`;
  }
  if (statement.status === "open") {
    return `${formatShortDate(dueDate)} · ${kind} · open · pay early`;
  }
  return `${formatShortDate(dueDate)} · ${kind} statement`;
}

function CreditCharges({
  statement,
  selectedIds,
  onToggle,
  selectable,
}: {
  statement: CreditStatement;
  selectedIds: string[];
  onToggle: (id: string, checked: boolean) => void;
  selectable: boolean;
}) {
  if (statement.charges.length === 0) return null;
  const selected = new Set(selectedIds);
  return (
    <ul className="mt-2 space-y-1 border-t border-border pt-2">
      {selectable ? (
        <p className="pb-1 text-xs text-muted-foreground">
          Tick the swipes to pay now. Leave them unticked to pay a custom amount.
        </p>
      ) : null}
      {statement.charges.map((charge) => {
        const paid = charge.remaining_cents <= 0;
        return (
          <li key={charge.id} className="flex items-center gap-2 text-xs">
            {selectable && !paid ? (
              <Checkbox
                checked={selected.has(charge.id)}
                aria-label={`Pay ${charge.category}`}
                onCheckedChange={(value) =>
                  onToggle(charge.id, value === true)
                }
              />
            ) : (
              <span className="size-4 shrink-0" aria-hidden />
            )}
            <span
              className={cn(
                "min-w-0 flex-1 truncate text-muted-foreground",
                paid && "line-through"
              )}
            >
              {formatShortDate(charge.date)} · {charge.category}
              {charge.note ? ` · ${charge.note}` : ""}
            </span>
            <span className="shrink-0 tabular-nums">
              <Money
                cents={paid ? charge.amount_cents : charge.remaining_cents}
                className={cn(paid && "text-muted-foreground")}
              />
            </span>
          </li>
        );
      })}
    </ul>
  );
}

function CreditDueRow({
  item,
  index,
  muted,
}: {
  item: Extract<DueItem, { source: "credit" }>;
  index: number;
  muted?: boolean;
}) {
  const { accounts } = usePreferences();
  const cashAccounts = accounts.filter((account) => !isCreditAccount(account));
  const overdue =
    !muted && item.dueDate < format(new Date(), "yyyy-MM-dd");
  const unpaidIds = useMemo(
    () =>
      item.statement.charges
        .filter((charge) => charge.remaining_cents > 0)
        .map((charge) => charge.id),
    [item.statement.charges]
  );
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  useEffect(() => {
    setSelectedIds((current) =>
      current.filter((id) => unpaidIds.includes(id))
    );
  }, [unpaidIds]);

  const selectedCents = item.statement.charges
    .filter((charge) => selectedIds.includes(charge.id))
    .reduce((sum, charge) => sum + charge.remaining_cents, 0);
  const payCents =
    selectedCents > 0 ? selectedCents : item.statement.remaining_cents;

  return (
    <li
      className="animate-list-item py-3"
      style={{ animationDelay: `${index * 40}ms` }}
    >
      <div className="flex items-start gap-3">
        <span className="size-4 shrink-0" aria-hidden />
        <details className="group min-w-0 flex-1" open={!muted}>
          <summary className="flex cursor-pointer list-none items-start gap-2 [&::-webkit-details-marker]:hidden">
            <ChevronDown className="mt-1 size-3.5 shrink-0 text-muted-foreground transition-transform group-open:rotate-180" />
            <div className="min-w-0 flex-1">
              <p
                className={cn(
                  "truncate text-sm font-medium",
                  muted && "text-muted-foreground line-through"
                )}
              >
                {item.account.name}
              </p>
              <p
                className={cn(
                  "truncate text-xs text-muted-foreground",
                  overdue && "text-destructive"
                )}
              >
                {creditDetail(item.statement, item.dueDate)}
                {selectedCents > 0
                  ? ` · paying ${selectedIds.length}`
                  : ""}
              </p>
            </div>
          </summary>
          <CreditCharges
            statement={item.statement}
            selectedIds={selectedIds}
            selectable={!muted}
            onToggle={(id, checked) => {
              setSelectedIds((current) =>
                checked
                  ? [...current, id]
                  : current.filter((itemId) => itemId !== id)
              );
            }}
          />
        </details>
        <Money
          cents={selectedCents > 0 ? selectedCents : item.amountCents}
          className={cn(
            "shrink-0 tabular-nums text-sm",
            muted && "text-muted-foreground",
            overdue && "text-destructive"
          )}
        />
        <div className="flex items-center">
          {muted ? (
            <span className="size-8" aria-hidden />
          ) : (
            <PayCreditDialog
              account={item.account}
              cashAccounts={cashAccounts}
              suggestedCents={payCents}
              chargeIds={selectedIds}
              trigger={
                <Button variant="ghost" size="sm" className="h-7 px-2 text-xs">
                  Pay
                </Button>
              }
            />
          )}
        </div>
      </div>
    </li>
  );
}

function DueRow({
  item,
  index,
  muted,
}: {
  item: DueItem;
  index: number;
  muted?: boolean;
}) {
  if (item.source === "credit") {
    return <CreditDueRow item={item} index={index} muted={muted} />;
  }

  if (item.source === "bill") {
    const overdue =
      !muted &&
      !item.bill.is_paid &&
      item.dueDate < format(new Date(), "yyyy-MM-dd");
    return (
      <RowShell
        leading={<PaidCheckbox bill={item.bill} />}
        name={item.bill.name}
        detail={billDetail(item.bill, item.dueDate)}
        detailClassName={overdue ? "text-destructive" : undefined}
        cents={item.amountCents}
        actions={<BillActions item={item.bill} />}
        delay={index * 40}
        muted={muted}
      />
    );
  }

  return (
    <RowShell
      name={item.debt.name}
      detail={`${formatShortDate(item.dueDate)} · ${DEBT_KIND_LABELS[item.debt.kind]} payment`}
      cents={item.amountCents}
      actions={
        <DebtDialog
          item={item.debt}
          trigger={
            <Button variant="ghost" size="icon-sm" aria-label="Edit">
              <Pencil className="size-4" />
            </Button>
          }
        />
      }
      delay={index * 40}
      muted={muted}
    />
  );
}

function PayableGroup({
  title,
  tone,
  items,
  startIndex = 0,
}: {
  title: string;
  tone?: "danger";
  items: DueItem[];
  startIndex?: number;
}) {
  return (
    <div>
      <h3
        className={cn(
          "mb-2 text-xs font-medium uppercase tracking-wide",
          tone === "danger" ? "text-destructive" : "text-muted-foreground"
        )}
      >
        {title}
      </h3>
      <ul className="divide-y divide-border rounded-2xl bg-card px-4 ring-1 ring-foreground/8">
        {items.map((item, i) => (
          <DueRow
            key={
              item.source === "bill"
                ? `bill-${item.bill.id}`
                : item.source === "credit"
                  ? `credit-${item.account.id}-${item.statement.period_end}`
                  : `debt-${item.debt.id}`
            }
            item={item}
            index={startIndex + i}
          />
        ))}
      </ul>
    </div>
  );
}

export function PayableSchedule({
  overdue,
  upcoming,
  later,
  paid,
}: {
  overdue: DueItem[];
  upcoming: DueItem[];
  later: DueItem[];
  paid: DueItem[];
}) {
  const openCount = overdue.length + upcoming.length + later.length;

  return (
    <div className="space-y-6">
      {openCount > 0 ? (
        <>
          {overdue.length > 0 ? (
            <PayableGroup title="Overdue" tone="danger" items={overdue} />
          ) : null}
          {upcoming.length > 0 ? (
            <PayableGroup
              title="Coming up"
              items={upcoming}
              startIndex={overdue.length}
            />
          ) : null}
          {later.length > 0 ? (
            <PayableGroup
              title="Later"
              items={later}
              startIndex={overdue.length + upcoming.length}
            />
          ) : null}
        </>
      ) : paid.length === 0 ? (
        <p className="rounded-2xl bg-card px-4 py-5 text-sm text-muted-foreground ring-1 ring-foreground/8">
          Nothing left to pay this month.
        </p>
      ) : null}

      {paid.length > 0 ? (
        <details>
          <summary className="cursor-pointer text-sm text-muted-foreground transition-colors hover:text-foreground">
            Paid · {paid.length}
          </summary>
          <ul className="mt-3 divide-y divide-border rounded-2xl bg-card px-4 ring-1 ring-foreground/8">
            {paid.map((item, i) => (
              <DueRow
                key={
                  item.source === "bill"
                    ? `paid-bill-${item.bill.id}`
                    : item.source === "credit"
                      ? `paid-credit-${item.account.id}-${item.statement.period_end}`
                      : `paid-debt-${item.debt.id}`
                }
                item={item}
                index={i}
                muted
              />
            ))}
          </ul>
        </details>
      ) : null}
    </div>
  );
}

function debtDetail(item: Debt) {
  const parts = [DEBT_KIND_LABELS[item.kind] ?? item.kind];
  if (item.interest_rate != null) {
    parts.push(`${item.interest_rate}%`);
  }
  if (item.due_day) parts.push(`due the ${formatDueDay(item.due_day)}`);
  return parts.join(" · ");
}

export function DebtBalanceList({ items }: { items: Debt[] }) {
  return (
    <ul className="divide-y divide-border rounded-2xl bg-card px-4 ring-1 ring-foreground/8">
      {items.map((item, i) => (
        <li
          key={item.id}
          className="animate-list-item flex items-center gap-3 py-3"
          style={{ animationDelay: `${i * 40}ms` }}
        >
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium">{item.name}</p>
            <p className="truncate text-xs text-muted-foreground">{debtDetail(item)}</p>
          </div>
          <div className="text-right">
            <Money
              cents={item.balance_cents}
              className="tabular-nums text-sm text-destructive"
            />
            {item.min_payment_cents != null ? (
              <p className="text-xs text-muted-foreground">
                next <Money cents={item.min_payment_cents} />
              </p>
            ) : null}
          </div>
          <div className="flex items-center">
            <DebtDialog
              item={item}
              trigger={
                <Button variant="ghost" size="icon-sm" aria-label="Edit">
                  <Pencil className="size-4" />
                </Button>
              }
            />
            <DeleteButton onDelete={() => deleteDebtAction(item.id)} />
          </div>
        </li>
      ))}
    </ul>
  );
}
