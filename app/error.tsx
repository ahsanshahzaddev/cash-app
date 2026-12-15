"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AlertTriangle, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export default function ErrorBoundary({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Application error:", error);
  }, [error]);

  return (
    <main className="app-canvas flex min-h-dvh items-center justify-center px-4 py-10">
      <Card className="glass-card w-full max-w-md rounded-3xl border-0 text-center">
        <CardHeader className="space-y-2">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-destructive/10 text-destructive">
            <AlertTriangle className="h-6 w-6" aria-hidden="true" />
          </div>
          <CardTitle className="text-xl">Something went wrong</CardTitle>
          <CardDescription>
            An unexpected error occurred  while loading this page. Your ledger 
            data is safe.
          </CardDescription>
        </CardHeader>

        <CardContent className="flex flex-col gap-2.5 sm:flex-row sm:justify-center">
          <Button type="button" onClick={reset} className="rounded-xl">
            <RotateCcw className="mr-2 h-4 w-4" aria-hidden="true" />
            Try again
          </Button>
          <Link
            href="/dashboard"
            className="inline-flex h-9 items-center justify-center rounded-xl border bg-background px-4 text-sm font-medium transition-colors hover:bg-muted"
          >
            Back to Dashboard
          </Link>
        </CardContent>
      </Card>
    </main>
  );
}
