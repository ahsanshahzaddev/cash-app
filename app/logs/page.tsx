import { Suspense } from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { transactionFilterSchema } from "@/lib/validations";
import { getTransactionsPage } from "@/models/transaction";
import { AppNav } from "@/components/app-nav";
import { LogsExplorer } from "@/components/logs-explorer";
import { LogsSkeleton } from "@/components/skeletons";

export const metadata: Metadata = {
  title: "Transaction Logs | Money Tracker",
};

interface LogsPageProps {
  searchParams: Promise<{
    type?: string;
    from?: string;
    to?: string;
  }>;
}

async function LogsContent({
  searchParams,
}: {
  searchParams: LogsPageProps["searchParams"];
}) {
  const session = await auth();
  if (!session?.user) {
    redirect("/login");
  }

  const rawParams = await searchParams;
  const parsed = transactionFilterSchema.safeParse({
    type: rawParams.type ?? "all",
    from: rawParams.from ?? "",
    to: rawParams.to ?? "",
  });

  const filters = parsed.success
    ? {
        type: parsed.data.type,
        from: parsed.data.from ?? "",
        to: parsed.data.to ?? "",
      }
    : { type: "all" as const, from: "", to: "" };

  const initialData = await getTransactionsPage({
    type: filters.type,
    from: filters.from || undefined,
    to: filters.to || undefined,
  });

  return (
    <div className="app-canvas flex min-h-dvh flex-col">
      <AppNav userName={session.user.name} userRole={session.user.role} />

      <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-5 px-3 pt-4 pb-28 sm:gap-6 sm:px-4 sm:pt-6 md:pb-10">
        <div className="px-1">
          <h1 className="text-2xl font-bold tracking-tight">
            Transaction Logs
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Complete immutable ledger of all credits and deductions.
          </p>
        </div>

        <LogsExplorer initialData={initialData} initialFilters={filters} />
      </main>
    </div>
  );
}

export default function LogsPage({ searchParams }: LogsPageProps) {
  return (
    <Suspense fallback={<LogsSkeleton />}>
      <LogsContent searchParams={searchParams} />
    </Suspense>
  );
}
