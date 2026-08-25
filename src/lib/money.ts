import { addDays, format, parseISO, startOfMonth, endOfMonth } from "date-fns";
import { DEFAULT_CURRENCY, DEFAULT_LOCALE } from "@/lib/countries";

export function formatCurrency(
  cents: number,
  currency = DEFAULT_CURRENCY,
  locale = DEFAULT_LOCALE
): string {
  try {
    return new Intl.NumberFormat(locale, {
      style: "currency",
      currency,
    }).format(cents / 100);
  } catch {
    return new Intl.NumberFormat(DEFAULT_LOCALE, {
      style: "currency",
      currency: DEFAULT_CURRENCY,
    }).format(cents / 100);
  }
}

export function dollarsToCents(dollars: number): number {
  return Math.round(dollars * 100);
}

export function centsToDollars(cents: number): number {
  return cents / 100;
}

export function currentMonthParam(date = new Date()): string {
  return format(date, "yyyy-MM");
}

export function currentDateParam(date = new Date()): string {
  return format(date, "yyyy-MM-dd");
}

export function monthRange(month: string): { start: string; end: string } {
  const base = parseISO(`${month}-01`);
  return {
    start: format(startOfMonth(base), "yyyy-MM-dd"),
    end: format(endOfMonth(base), "yyyy-MM-dd"),
  };
}

export function parseAmountInput(value: string): number | null {
  const cleaned = value.replace(/[$,\s]/g, "");
  if (!cleaned) return null;
  const num = Number(cleaned);
  if (Number.isNaN(num) || num < 0) return null;
  return dollarsToCents(num);
}

export function formatShortDate(isoDate: string, from = new Date()): string {
  const date = parseISO(isoDate);
  if (date.getFullYear() === from.getFullYear()) {
    return format(date, "MMM d");
  }
  return format(date, "MMM d, yyyy");
}

export function formatDayHeading(isoDate: string, from = new Date()): string {
  const today = format(from, "yyyy-MM-dd");
  const yesterday = format(addDays(from, -1), "yyyy-MM-dd");
  if (isoDate === today) return "Today";
  if (isoDate === yesterday) return "Yesterday";
  const date = parseISO(isoDate);
  if (date.getFullYear() === from.getFullYear()) {
    return format(date, "EEE, MMM d");
  }
  return format(date, "EEE, MMM d, yyyy");
}

export function formatDueDay(day: number): string {
  const n = Math.min(Math.max(Math.round(day), 1), 31);
  const mod100 = n % 100;
  const suffix =
    mod100 >= 11 && mod100 <= 13
      ? "th"
      : n % 10 === 1
        ? "st"
        : n % 10 === 2
          ? "nd"
          : n % 10 === 3
            ? "rd"
            : "th";
  return `${n}${suffix}`;
}
