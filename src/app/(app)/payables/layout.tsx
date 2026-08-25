import { PageHeader } from "@/components/layout/nav";

export default function PayablesLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="animate-fade-in mx-auto w-full max-w-3xl">
      <PageHeader
        title="Payables"
        description="What to pay this month, and what you still owe."
      />
      {children}
    </div>
  );
}
