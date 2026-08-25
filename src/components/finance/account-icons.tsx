"use client";

import type { LucideIcon } from "lucide-react";
import {
  Banknote,
  Building2,
  Check,
  Coins,
  CreditCard,
  Landmark,
  Palette,
  PiggyBank,
  Smartphone,
  Wallet,
  WalletCards,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  ACCOUNT_COLOR_HEX,
  ACCOUNT_COLOR_KEYS,
  ACCOUNT_ICON_KEYS,
  type AccountColorKey,
  type AccountIconKey,
} from "@/lib/account-presets";

const ICONS: Record<AccountIconKey, LucideIcon> = {
  cash: Banknote,
  gcash: Smartphone,
  maya: Wallet,
  gotyme: Landmark,
  maribank: Building2,
  bdo: Landmark,
  bank: Landmark,
  card: CreditCard,
  savings: PiggyBank,
  ewallet: Smartphone,
  wallet: WalletCards,
  coins: Coins,
};

const ICON_LABELS: Record<AccountIconKey, string> = {
  cash: "Cash",
  gcash: "GCash",
  maya: "Maya",
  gotyme: "GoTyme",
  maribank: "MariBank",
  bdo: "BDO",
  bank: "Bank",
  card: "Card",
  savings: "Savings",
  ewallet: "E-wallet",
  wallet: "Wallet",
  coins: "Coins",
};

export function isAccountIcon(value: string): value is AccountIconKey {
  return (ACCOUNT_ICON_KEYS as readonly string[]).includes(value);
}

export function isAccountColor(value: string): value is AccountColorKey {
  return (ACCOUNT_COLOR_KEYS as readonly string[]).includes(value);
}

export function toHexColor(color: string): string {
  const trimmed = color.trim();
  if (/^#([0-9a-fA-F]{6})$/.test(trimmed)) {
    return trimmed.toLowerCase();
  }
  if (/^#([0-9a-fA-F]{3})$/.test(trimmed)) {
    const [, r, g, b] = trimmed;
    return `#${r}${r}${g}${g}${b}${b}`.toLowerCase();
  }
  if (isAccountColor(trimmed)) return ACCOUNT_COLOR_HEX[trimmed];
  return ACCOUNT_COLOR_HEX.stone;
}

export function AccountGlyph({
  icon,
  color,
  className,
  size = "md",
}: {
  icon: string;
  color: string;
  className?: string;
  size?: "sm" | "md" | "lg";
}) {
  const key = isAccountIcon(icon) ? icon : "wallet";
  const hex = toHexColor(color);
  const Icon = ICONS[key];
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-xl",
        size === "sm" && "size-8",
        size === "md" && "size-11",
        size === "lg" && "size-12",
        className
      )}
      style={{
        backgroundColor: `color-mix(in srgb, ${hex} 22%, transparent)`,
        color: hex,
      }}
    >
      <Icon
        className={cn(
          size === "sm" && "size-3.5",
          size === "md" && "size-5",
          size === "lg" && "size-6"
        )}
      />
    </span>
  );
}

export function IconPicker({
  name,
  value,
}: {
  name: string;
  value: string;
}) {
  return (
    <div className="grid grid-cols-4 gap-1.5 sm:grid-cols-6">
      {ACCOUNT_ICON_KEYS.map((key) => (
        <label key={key} className="cursor-pointer">
          <input
            type="radio"
            name={name}
            value={key}
            defaultChecked={value === key}
            className="peer sr-only"
          />
          <span
            title={ICON_LABELS[key]}
            className="flex size-11 items-center justify-center rounded-xl border border-transparent bg-muted/60 text-muted-foreground transition-colors peer-checked:border-ring peer-checked:bg-accent peer-checked:text-accent-foreground"
          >
            {(() => {
              const Icon = ICONS[key];
              return <Icon className="size-4" />;
            })()}
          </span>
        </label>
      ))}
    </div>
  );
}

export function ColorPicker({
  value,
  onChange,
}: {
  value: string;
  onChange: (color: string) => void;
}) {
  const hex = toHexColor(value);
  return (
    <div className="space-y-3">
      <label className="relative flex cursor-pointer items-center gap-3 overflow-hidden rounded-xl border border-input bg-muted/50 px-3 py-2 transition-colors hover:border-ring hover:bg-muted">
        <span
          className="flex size-9 shrink-0 items-center justify-center rounded-lg shadow-inner ring-1 ring-foreground/20"
          style={{ backgroundColor: hex }}
        >
          <Palette className="size-4 text-white mix-blend-difference" />
        </span>
        <span className="min-w-0">
          <span className="block text-sm font-medium">Pick a color</span>
          <span className="block text-xs tabular-nums text-muted-foreground">
            {hex}
          </span>
        </span>
        <input
          type="color"
          value={hex}
          onChange={(e) => onChange(e.target.value)}
          className="absolute inset-0 cursor-pointer opacity-0"
          aria-label="Pick a custom color"
        />
      </label>
      <div className="flex flex-wrap gap-2">
        {ACCOUNT_COLOR_KEYS.map((key) => {
          const swatch = ACCOUNT_COLOR_HEX[key];
          const selected = hex === swatch;
          return (
            <button
              key={key}
              type="button"
              title={key}
              aria-label={key}
              aria-pressed={selected}
              onClick={() => onChange(swatch)}
              className={cn(
                "flex size-8 items-center justify-center rounded-full border border-foreground/20 shadow-sm transition-transform hover:scale-110",
                selected && "ring-2 ring-foreground ring-offset-2 ring-offset-popover"
              )}
              style={{ backgroundColor: swatch }}
            >
              {selected ? (
                <Check className="size-3.5 text-white mix-blend-difference" />
              ) : null}
            </button>
          );
        })}
      </div>
    </div>
  );
}
