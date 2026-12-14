import { Suspense } from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ShieldCheck, Eye, Wallet } from "lucide-react";
import { auth } from "@/auth";
import { LogoutButton } from "@/components/logout-button";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Dashboard | Money Tracker",
};

async function DashboardContent() {
  const session = await auth();

  if (!session?.user) {
    redirect("/login");
  }

  const { name, username, role } = session.user;
  const isAdmin = role === "admin";

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-4 py-6 sm:py-10">
      <header className="flex items-center justify-between gap-4 border-b pb-4">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <Wallet className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h1 className="text-lg font-semibold leading-tight tracking-tight">
              Money Tracker
            </h1>
            <p className="text-xs text-muted-foreground">Private Dashboard</p>
          </div>
        </div>

        <LogoutButton />
      </header>

      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle className="text-xl">Welcome back, {name}</CardTitle>
              <CardDescription className="mt-1">
                Signed in as <span className="font-mono">@{username}</span>
              </CardDescription>
            </div>

            <Badge
              variant={isAdmin ? "default" : "secondary"}
              className="gap-1.5 px-2.5 py-1 capitalize"
            >
              {isAdmin ? (
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <Eye className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              {role}
            </Badge>
          </div>
        </CardHeader>

        <CardContent className="text-sm text-muted-foreground">
          {isAdmin ? (
            <p>
              You have <strong>Admin</strong> access. You can record and manage
              transactions and balances once tracking modules are added.
            </p>
          ) : (
            <p>
              You have <strong>Viewer</strong> access. You can view balances and
              transaction history in read-only mode.
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function DashboardFallback() {
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-4 py-6 sm:py-10">
      <div className="h-14 animate-pulse rounded-lg bg-muted" />
      <div className="h-40 animate-pulse rounded-xl bg-muted" />
    </div>
  );
}

export default function DashboardPage() {
  return (
    <main className="min-h-dvh bg-muted/20">
      <Suspense fallback={<DashboardFallback />}>
        <DashboardContent />
      </Suspense>
    </main>
  );
}
