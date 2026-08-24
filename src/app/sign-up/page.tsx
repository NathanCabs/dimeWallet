import Link from "next/link";
import { SignUpForm } from "@/components/auth/auth-forms";
import { ThemeToggle } from "@/components/theme/theme-toggle";

export default function SignUpPage() {
  return (
    <main className="relative flex min-h-full flex-1 items-center justify-center px-6 py-16">
      <div className="absolute right-4 top-4">
        <ThemeToggle />
      </div>
      <div className="w-full max-w-sm animate-fade-in">
        <Link href="/" className="font-heading text-2xl tracking-tight">
          dimeWallet
        </Link>
        <h1 className="mt-8 font-heading text-3xl tracking-tight">Create account</h1>
        <p className="mt-1 mb-6 text-sm text-muted-foreground">
          Free to start. Your data stays tied to your account.
        </p>
        <SignUpForm />
      </div>
    </main>
  );
}
