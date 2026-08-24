"use client";

import Link from "next/link";
import { cn } from "@/lib/utils";
import {
  LayoutDashboard,
  ArrowDownLeft,
  ArrowUpRight,
  LineChart,
  Receipt,
  Settings,
  WalletCards,
} from "lucide-react";
import { ThemeToggle } from "@/components/theme/theme-toggle";

const navItems = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/wallet", label: "Wallet", icon: WalletCards },
  { href: "/expenses", label: "Expenses", icon: ArrowDownLeft },
  { href: "/income", label: "Income", icon: ArrowUpRight },
  { href: "/investments", label: "Investments", icon: LineChart },
  { href: "/payables", label: "Payables", icon: Receipt },
  { href: "/settings", label: "Settings", icon: Settings },
];

export function Sidebar({
  pathname,
  email,
}: {
  pathname: string;
  email?: string | null;
}) {
  return (
    <aside className="fixed inset-y-0 left-0 z-30 hidden w-60 flex-col border-r border-sidebar-border bg-sidebar md:flex">
      <div className="flex h-16 items-center justify-between px-5">
        <Link href="/dashboard" className="font-heading text-xl tracking-tight text-foreground">
          dimeWallet
        </Link>
        <ThemeToggle />
      </div>
      <nav className="flex flex-1 flex-col gap-0.5 px-3 py-2">
        {navItems.map((item) => {
          const active = pathname === item.href || pathname.startsWith(item.href + "/");
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors",
                active
                  ? "bg-sidebar-accent text-sidebar-accent-foreground font-medium"
                  : "text-muted-foreground hover:bg-sidebar-accent/60 hover:text-foreground"
              )}
            >
              <Icon className="size-4 shrink-0" />
              {item.label}
            </Link>
          );
        })}
      </nav>
      {email ? (
        <div className="mt-auto border-t border-sidebar-border px-4 py-3">
          <p className="truncate text-xs text-muted-foreground">{email}</p>
        </div>
      ) : null}
    </aside>
  );
}

export function MobileNav({ pathname }: { pathname: string }) {
  const main = navItems.slice(0, 4);
  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-card/95 backdrop-blur md:hidden">
      <ul className="flex items-stretch justify-around px-1 py-1.5">
        {main.map((item) => {
          const active = pathname === item.href;
          const Icon = item.icon;
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                className={cn(
                  "flex flex-col items-center gap-0.5 rounded-md px-2.5 py-1 text-[10px]",
                  active ? "text-primary" : "text-muted-foreground"
                )}
              >
                <Icon className="size-5" />
                {item.label}
              </Link>
            </li>
          );
        })}
        <li>
          <Link
            href="/settings"
            className={cn(
              "flex flex-col items-center gap-0.5 rounded-md px-2.5 py-1 text-[10px]",
              pathname === "/settings" ? "text-primary" : "text-muted-foreground"
            )}
          >
            <Settings className="size-5" />
            More
          </Link>
        </li>
      </ul>
    </nav>
  );
}

export function PageHeader({
  title,
  description,
  actions,
}: {
  title: string;
  description?: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="font-heading text-3xl tracking-tight text-foreground">{title}</h1>
        {description ? (
          <p className="mt-1 text-sm text-muted-foreground">{description}</p>
        ) : null}
      </div>
      {actions ? <div className="flex flex-wrap gap-2">{actions}</div> : null}
    </div>
  );
}
