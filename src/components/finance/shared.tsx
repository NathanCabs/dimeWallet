"use client";

import Link from "next/link";
import { Money } from "@/components/providers/preferences";
import { cn } from "@/lib/utils";

export function SummaryStat({
  label,
  cents,
  hint,
  tone = "default",
}: {
  label: string;
  cents: number;
  hint?: string;
  tone?: "default" | "positive" | "negative";
}) {
  return (
    <div className="animate-fade-in border-b border-border/80 py-4 first:pt-0 last:border-0">
      <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{label}</p>
      <p
        className={cn(
          "mt-1 font-heading text-xl font-semibold tabular-nums tracking-tight sm:text-2xl",
          tone === "positive" && "text-primary",
          tone === "negative" && "text-destructive"
        )}
      >
        <Money cents={cents} />
      </p>
      {hint ? <p className="mt-0.5 text-sm text-muted-foreground">{hint}</p> : null}
    </div>
  );
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="animate-fade-in flex flex-col items-start gap-3 rounded-2xl border border-dashed border-border px-4 py-8 sm:px-5 sm:py-10">
      <h2 className="font-heading text-lg font-semibold sm:text-xl">{title}</h2>
      <p className="max-w-md text-sm leading-relaxed text-muted-foreground sm:text-base">{description}</p>
      {action}
    </div>
  );
}

export function MonthFilter({
  month,
  basePath,
}: {
  month: string;
  basePath: string;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <label htmlFor="month" className="text-sm text-muted-foreground">
        Month
      </label>
      <input
        id="month"
        name="month"
        type="month"
        defaultValue={month}
        className="h-10 min-w-0 rounded-lg border border-input bg-transparent px-3 text-base dark:bg-input/30"
        onChange={(e) => {
          const value = e.currentTarget.value;
          if (value) {
            window.location.href = `${basePath}?month=${value}`;
          }
        }}
      />
    </div>
  );
}

export function PeriodFilter({
  view,
  month,
  date,
  basePath,
}: {
  view: "month" | "day";
  month: string;
  date: string;
  basePath: string;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <div className="flex rounded-lg border border-input p-0.5 dark:bg-input/30">
        <Link
          href={`${basePath}?view=month&month=${month}`}
          className={cn(
            "rounded-md px-3 py-1.5 text-sm transition-colors",
            view === "month"
              ? "bg-muted font-medium text-foreground"
              : "text-muted-foreground hover:text-foreground"
          )}
        >
          Monthly
        </Link>
        <Link
          href={`${basePath}?view=day&date=${date}`}
          className={cn(
            "rounded-md px-3 py-1.5 text-sm transition-colors",
            view === "day"
              ? "bg-muted font-medium text-foreground"
              : "text-muted-foreground hover:text-foreground"
          )}
        >
          Daily
        </Link>
      </div>
      {view === "day" ? (
        <input
          id="day"
          name="day"
          type="date"
          aria-label="Day"
          defaultValue={date}
          className="h-10 min-w-0 rounded-lg border border-input bg-transparent px-3 text-base dark:bg-input/30"
          onChange={(e) => {
            const value = e.currentTarget.value;
            if (value) {
              window.location.href = `${basePath}?view=day&date=${value}`;
            }
          }}
        />
      ) : (
        <input
          id="month"
          name="month"
          type="month"
          aria-label="Month"
          defaultValue={month}
          className="h-10 min-w-0 rounded-lg border border-input bg-transparent px-3 text-base dark:bg-input/30"
          onChange={(e) => {
            const value = e.currentTarget.value;
            if (value) {
              window.location.href = `${basePath}?view=month&month=${value}`;
            }
          }}
        />
      )}
    </div>
  );
}
