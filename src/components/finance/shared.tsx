"use client";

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
      <p className="text-xs uppercase tracking-wide text-muted-foreground">{label}</p>
      <p
        className={cn(
          "mt-1 font-heading text-2xl tabular-nums tracking-tight",
          tone === "positive" && "text-primary",
          tone === "negative" && "text-destructive"
        )}
      >
        <Money cents={cents} />
      </p>
      {hint ? <p className="mt-0.5 text-xs text-muted-foreground">{hint}</p> : null}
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
    <div className="animate-fade-in flex flex-col items-start gap-3 rounded-2xl border border-dashed border-border px-5 py-10">
      <h2 className="font-heading text-lg">{title}</h2>
      <p className="max-w-md text-sm text-muted-foreground">{description}</p>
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
    <div className="flex items-center gap-2">
      <label htmlFor="month" className="text-sm text-muted-foreground">
        Month
      </label>
      <input
        id="month"
        name="month"
        type="month"
        defaultValue={month}
        className="h-9 rounded-lg border border-input bg-transparent px-3 text-sm dark:bg-input/30"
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
