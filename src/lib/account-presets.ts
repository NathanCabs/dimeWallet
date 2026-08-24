export const ACCOUNT_ICON_KEYS = [
  "cash",
  "gcash",
  "maya",
  "gotyme",
  "maribank",
  "bdo",
  "bank",
  "card",
  "savings",
  "ewallet",
  "wallet",
  "coins",
] as const;

export type AccountIconKey = (typeof ACCOUNT_ICON_KEYS)[number];

export const ACCOUNT_COLOR_KEYS = [
  "amber",
  "blue",
  "emerald",
  "rose",
  "violet",
  "sky",
  "orange",
  "stone",
] as const;

export type AccountColorKey = (typeof ACCOUNT_COLOR_KEYS)[number];

export type AccountTemplate = {
  name: string;
  icon: AccountIconKey;
  color: string;
  accountKind?: "cash" | "credit_card" | "bnpl";
};

export const ACCOUNT_COLOR_HEX: Record<AccountColorKey, string> = {
  amber: "#d97706",
  blue: "#0284c7",
  emerald: "#059669",
  rose: "#e11d48",
  violet: "#7c3aed",
  sky: "#0891b2",
  orange: "#ea580c",
  stone: "#78716c",
};

export const ACCOUNT_TEMPLATES: AccountTemplate[] = [
  { name: "Cash", icon: "cash", color: ACCOUNT_COLOR_HEX.amber },
  { name: "GCash", icon: "gcash", color: ACCOUNT_COLOR_HEX.blue },
  { name: "Maya", icon: "maya", color: ACCOUNT_COLOR_HEX.emerald },
  { name: "GoTyme", icon: "gotyme", color: ACCOUNT_COLOR_HEX.amber },
  { name: "MariBank", icon: "maribank", color: ACCOUNT_COLOR_HEX.rose },
  { name: "BDO", icon: "bdo", color: ACCOUNT_COLOR_HEX.blue },
  { name: "BPI", icon: "bank", color: ACCOUNT_COLOR_HEX.rose },
  { name: "UnionBank", icon: "bank", color: ACCOUNT_COLOR_HEX.orange },
  { name: "Metrobank", icon: "bank", color: ACCOUNT_COLOR_HEX.stone },
  { name: "Bank", icon: "bank", color: ACCOUNT_COLOR_HEX.stone },
  { name: "Credit card", icon: "card", color: ACCOUNT_COLOR_HEX.violet, accountKind: "credit_card" },
  { name: "SPay Later", icon: "card", color: ACCOUNT_COLOR_HEX.sky, accountKind: "bnpl" },
  { name: "Atome", icon: "card", color: ACCOUNT_COLOR_HEX.orange, accountKind: "bnpl" },
  { name: "Billease", icon: "card", color: ACCOUNT_COLOR_HEX.rose, accountKind: "bnpl" },
  { name: "Pay later", icon: "card", color: ACCOUNT_COLOR_HEX.sky, accountKind: "bnpl" },
  { name: "Savings", icon: "savings", color: ACCOUNT_COLOR_HEX.emerald },
  { name: "Other", icon: "wallet", color: ACCOUNT_COLOR_HEX.stone },
];
