import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import {
  ArrowDownToLine,
  ArrowRight,
  ArrowUpFromLine,
  History,
  ReceiptText,
} from "lucide-react";
import { auth } from "@/auth";
import { formatKarachiDateTime, formatPKR } from "@/lib/format";
import { getDashboardSummary } from "@/models/transaction";
import { AppNav } from "@/components/app-nav";
import { BalanceCard } from "@/components/balance-card";
import { DashboardSkeleton } from "@/components/skeletons";
import { TransactionRow } from "@/components/transaction-row";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";

export const metadata: Metadata = {
  title: "Dashboard | Money Tracker",
};

async function DashboardContent() {
  const session = await auth();
  if (!session?.user) {
    redirect("/login");
  }

  const summary = await getDashboardSummary();
  const isAdmin = session.user.role === "admin";

  return (
    <div className="app-canvas flex min-h-dvh flex-col">
      <AppNav userName={session.user.name} userRole={session.user.role} />

      <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-5 px-3 pt-4 pb-28 sm:gap-6 sm:px-4 sm:pt-6 md:pb-10">
        {/* Hero Balance Card */}
        <BalanceCard balance={summary.balance} isAdmin={isAdmin} />

        {/* Monthly & Activity Stats (2-col compact on mobile, 3-col on desktop) */}
        <section
          aria-label="Monthly overview"
          className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4"
        >
          <Card className="glass-card animate-fade-up stagger-1 rounded-2xl border-0 transition-transform duration-200 hover:-translate-y-0.5">
            <CardContent className="flex flex-col justify-between gap-2 p-4 sm:flex-row sm:items-center sm:p-5">
              <div className="min-w-0 space-y-1">
                <p className="text-[11px] font-medium text-muted-foreground sm:text-xs">
                  Received this month
                </p>
                <p className="truncate text-lg font-bold tracking-tight tabular-nums text-emerald-600 sm:text-xl dark:text-emerald-400">
                  {formatPKR(summary.receivedThisMonth)}
                </p>
              </div>
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-500/12 text-emerald-600 ring-1 ring-emerald-500/20 sm:h-10 sm:w-10 dark:bg-emerald-500/18 dark:text-emerald-400">
                <ArrowDownToLine
                  className="h-4.5 w-4.5 sm:h-5 sm:w-5"
                  aria-hidden="true"
                />
              </div>
            </CardContent>
          </Card>

          <Card className="glass-card animate-fade-up stagger-2 rounded-2xl border-0 transition-transform duration-200 hover:-translate-y-0.5">
            <CardContent className="flex flex-col justify-between gap-2 p-4 sm:flex-row sm:items-center sm:p-5">
              <div className="min-w-0 space-y-1">
                <p className="text-[11px] font-medium text-muted-foreground sm:text-xs">
                  Withdrawn this month
                </p>
                <p className="truncate text-lg font-bold tracking-tight tabular-nums text-rose-600 sm:text-xl dark:text-rose-400">
                  {formatPKR(summary.withdrawnThisMonth)}
                </p>
              </div>
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-rose-500/12 text-rose-600 ring-1 ring-rose-500/20 sm:h-10 sm:w-10 dark:bg-rose-500/18 dark:text-rose-400">
                <ArrowUpFromLine
                  className="h-4.5 w-4.5 sm:h-5 sm:w-5"
                  aria-hidden="true"
                />
              </div>
            </CardContent>
          </Card>

          <Card className="glass-card animate-fade-up stagger-3 col-span-2 rounded-2xl border-0 transition-transform duration-200 hover:-translate-y-0.5 sm:col-span-1">
            <CardContent className="flex items-center justify-between gap-3 p-4 sm:p-5">
              <div className="min-w-0 space-y-1">
                <p className="text-[11px] font-medium text-muted-foreground sm:text-xs">
                  Last activity
                </p>
                <p className="truncate text-sm font-semibold text-foreground sm:text-base">
                  {summary.lastActivityAt
                    ? formatKarachiDateTime(summary.lastActivityAt)
                    : "No activity yet"}
                </p>
              </div>
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-sky-500/12 text-sky-600 ring-1 ring-sky-500/20 sm:h-10 sm:w-10 dark:bg-sky-500/18 dark:text-sky-400">
                <History
                  className="h-4.5 w-4.5 sm:h-5 sm:w-5"
                  aria-hidden="true"
                />
              </div>
            </CardContent>
          </Card>
        </section>

        {/* Recent Activity */}
        <Card className="glass-card animate-fade-up stagger-4 rounded-3xl border-0">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
            <div>
              <CardTitle className="text-base font-semibold sm:text-lg">
                Recent activity
              </CardTitle>
              <CardDescription className="text-xs">
                Latest 5 ledger entries
              </CardDescription>
            </div>
            <Link
              href="/logs"
              className="inline-flex h-8 items-center gap-1 rounded-full bg-secondary/80 px-3 text-xs font-semibold text-foreground transition-all hover:bg-secondary active:scale-95"
            >
              View all
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </CardHeader>

          <CardContent>
            {summary.recentTransactions.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-10 text-center">
                <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-muted text-muted-foreground">
                  <ReceiptText className="h-6 w-6" aria-hidden="true" />
                </div>
                <p className="text-sm font-semibold text-foreground">
                  No transactions yet
                </p>
                <p className="mt-1 max-w-xs text-xs text-muted-foreground">
                  {isAdmin
                    ? 'Tap "Add Salary" above to record your first entry.'
                    : "Transactions recorded by the admin will appear here."}
                </p>
              </div>
            ) : (
              <div>
                {summary.recentTransactions.map((tx, idx) => (
                  <div key={tx.id}>
                    <TransactionRow transaction={tx} index={idx} />
                    {idx < summary.recentTransactions.length - 1 && (
                      <Separator className="opacity-60" />
                    )}
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </main>
    </div>
  );
}

export default function DashboardPage() {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <DashboardContent />
    </Suspense>
  );
}
