"use client";

import { usePathname } from "next/navigation";
import { Sidebar, MobileNav } from "@/components/layout/nav";
import { ThemeToggle } from "@/components/theme/theme-toggle";

export function AppShell({
  email,
  children,
}: {
  email?: string | null;
  children: React.ReactNode;
}) {
  const pathname = usePathname();

  return (
    <div className="flex min-h-svh flex-1">
      <Sidebar pathname={pathname} email={email} />
      <div className="flex min-h-svh min-w-0 flex-1 flex-col lg:pl-56 xl:pl-60">
        <header className="flex h-14 items-center justify-between gap-3 border-b border-border px-4 sm:px-6 lg:hidden">
          <span className="font-heading text-lg font-semibold tracking-tight">dimeWallet</span>
          <ThemeToggle />
        </header>
        <main className="flex-1 px-4 py-5 pb-[calc(5.5rem+env(safe-area-inset-bottom))] sm:px-6 sm:py-6 lg:px-8 lg:pb-8">
          {children}
        </main>
        <MobileNav pathname={pathname} />
      </div>
    </div>
  );
}
