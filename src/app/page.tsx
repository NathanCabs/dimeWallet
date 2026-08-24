import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { ThemeToggle } from "@/components/theme/theme-toggle";

export default async function LandingPage() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (url && key) {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (user) redirect("/dashboard");
  }

  return (
    <main className="relative flex min-h-svh flex-1 flex-col overflow-hidden">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,color-mix(in_srgb,var(--primary)_10%,transparent)_0%,transparent_55%)]"
      />
      <header className="relative z-10 flex items-center justify-between px-6 py-5 md:px-10">
        <span className="font-heading text-xl tracking-tight">dimeWallet</span>
        <div className="flex items-center gap-1">
          <ThemeToggle />
          <Link
            href="/sign-in"
            className={cn(buttonVariants({ variant: "ghost" }))}
          >
            Sign in
          </Link>
          <Link href="/sign-up" className={cn(buttonVariants())}>
            Get started
          </Link>
        </div>
      </header>
      <section className="relative z-10 flex flex-1 flex-col justify-center px-6 pb-24 pt-8 md:px-10">
        <p className="animate-fade-in font-heading text-5xl leading-[1.05] tracking-tight text-foreground md:text-7xl">
          dimeWallet
        </p>
        <p
          className="animate-fade-in mt-4 max-w-md text-base text-muted-foreground md:text-lg"
          style={{ animationDelay: "80ms" }}
        >
          Track expenses, income, investments, and payables in one calm place.
        </p>
        <div
          className="animate-fade-in mt-8 flex flex-wrap gap-3"
          style={{ animationDelay: "140ms" }}
        >
          <Link href="/sign-up" className={cn(buttonVariants({ size: "lg" }))}>
            Start free
          </Link>
          <Link
            href="/sign-in"
            className={cn(buttonVariants({ size: "lg", variant: "outline" }))}
          >
            I have an account
          </Link>
        </div>
      </section>
    </main>
  );
}
