import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import {
  ArrowRight,
  Clock,
  ReceiptText,
  TrendingDown,
  TrendingUp,
} from "lucide-react";
import { auth } from "@/auth";
import { formatKarachiDateTime, formatPKR } from "@/lib/format";
import { getDashboardSummary } from "@/models/transaction";
import { AppNav } from "@/components/app-nav";
import { TransactionActionButtons } from "@/components/transaction-action-modal";
import { TransactionRow } from "@/components/transaction-row";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { DashboardSkeleton } from "@/components/skeletons";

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
    <div className="flex min-h-dvh flex-col bg-muted/25">
      <AppNav userName={session.user.name} userRole={session.user.role} />

      <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-6 px-4 pt-6 pb-24 md:py-8">
        {/* Hero Balance Card */}
        <Card className="overflow-hidden rounded-2xl border-0 bg-gradient-to-br from-zinc-900 via-zinc-900 to-zinc-800 text-zinc-50 shadow-md dark:from-zinc-900 dark:via-zinc-900 dark:to-emerald-950/60 dark:ring-1 dark:ring-white/10">
          <CardContent className="p-6 sm:p-8">
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-1.5">
                <p className="text-xs font-medium tracking-wider text-zinc-400 uppercase">
                  Available Balance
                </p>
                <p className="text-4xl font-bold tracking-tight tabular-nums sm:text-5xl">
                  {formatPKR(summary.balance)}
                </p>
              </div>
              <span className="rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-zinc-200">
                PKR
              </span>
            </div>

            {isAdmin && (
              <div className="mt-6">
                <TransactionActionButtons currentBalance={summary.balance} />
              </div>
            )}
          </CardContent>
        </Card>

        {/* Monthly & Activity Stats */}
        <section
          aria-label="Monthly overview"
          className="grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4"
        >
          <Card className="rounded-2xl shadow-xs">
            <CardContent className="flex items-center justify-between p-4 sm:p-5">
              <div className="space-y-1">
                <p className="text-xs font-medium text-muted-foreground">
                  Received this month
                </p>
                <p className="text-xl font-semibold tabular-nums text-emerald-600 dark:text-emerald-400">
                  {formatPKR(summary.receivedThisMonth)}
                </p>
              </div>
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/12 text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-400">
                <TrendingUp className="h-5 w-5" aria-hidden="true" />
              </div>
            </CardContent>
          </Card>

          <Card className="rounded-2xl shadow-xs">
            <CardContent className="flex items-center justify-between p-4 sm:p-5">
              <div className="space-y-1">
                <p className="text-xs font-medium text-muted-foreground">
                  Withdrawn this month
                </p>
                <p className="text-xl font-semibold tabular-nums text-rose-600 dark:text-rose-400">
                  {formatPKR(summary.withdrawnThisMonth)}
                </p>
              </div>
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-rose-500/12 text-rose-600 dark:bg-rose-500/20 dark:text-rose-400">
                <TrendingDown className="h-5 w-5" aria-hidden="true" />
              </div>
            </CardContent>
          </Card>

          <Card className="rounded-2xl shadow-xs">
            <CardContent className="flex items-center justify-between p-4 sm:p-5">
              <div className="min-w-0 space-y-1">
                <p className="text-xs font-medium text-muted-foreground">
                  Last activity
                </p>
                <p className="truncate text-sm font-semibold text-foreground sm:text-base">
                  {summary.lastActivityAt
                    ? formatKarachiDateTime(summary.lastActivityAt)
                    : "No activity yet"}
                </p>
              </div>
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <Clock className="h-5 w-5" aria-hidden="true" />
              </div>
            </CardContent>
          </Card>
        </section>

        {/* Recent Activity */}
        <Card className="rounded-2xl shadow-xs">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
            <div>
              <CardTitle className="text-base font-semibold sm:text-lg">
                Recent activity
              </CardTitle>
              <CardDescription>Latest 5 ledger entries</CardDescription>
            </div>
            <Link
              href="/logs"
              className="inline-flex h-8 items-center gap-1 rounded-lg px-2.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              View all
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </CardHeader>

          <CardContent>
            {summary.recentTransactions.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-10 text-center">
                <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
                  <ReceiptText className="h-6 w-6" aria-hidden="true" />
                </div>
                <p className="text-sm font-medium text-foreground">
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
                    <TransactionRow transaction={tx} />
                    {idx < summary.recentTransactions.length - 1 && (
                      <Separator />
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
