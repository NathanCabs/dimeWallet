import Link from "next/link";
import { SignInForm } from "@/components/auth/auth-forms";
import { ThemeToggle } from "@/components/theme/theme-toggle";

export default function SignInPage() {
  return (
    <main className="relative flex min-h-full flex-1 items-center justify-center px-4 py-16 sm:px-6">
      <div className="absolute right-4 top-4">
        <ThemeToggle />
      </div>
      <div className="w-full max-w-sm animate-fade-in">
        <Link href="/" className="font-heading text-2xl font-semibold tracking-tight">
          dimeWallet
        </Link>
        <h1 className="mt-8 font-heading text-3xl font-semibold tracking-tight">Sign in</h1>
        <p className="mt-1 mb-6 text-base text-muted-foreground">
          Welcome back — your money map awaits.
        </p>
        <SignInForm />
      </div>
    </main>
  );
}
