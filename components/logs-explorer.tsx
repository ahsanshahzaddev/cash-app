"use client";

import { useState, useTransition } from "react";
import {
  Calendar,
  ChevronDown,
  FileDown,
  Loader2,
  ReceiptText,
  RotateCcw,
} from "lucide-react";
import { toast } from "sonner";
import { loadTransactionsPageAction } from "@/lib/actions/transactions";
import { generateTransactionsPdf } from "@/lib/pdf-export";
import { cn } from "@/lib/utils";
import type {
  ExportTransactionsPayload,
  PaginatedTransactions,
  TransactionItem,
} from "@/models/transaction";
import { TransactionRow } from "@/components/transaction-row";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";

type FilterType = "all" | "credit" | "debit";

interface LogsExplorerProps {
  initialData: PaginatedTransactions;
  initialFilters: {
    type: FilterType;
    from: string;
    to: string;
  };
}

const FILTER_TABS: { value: FilterType; label: string }[] = [
  { value: "all", label: "All" },
  { value: "credit", label: "Added" },
  { value: "debit", label: "Deducted" },
];

export function LogsExplorer({
  initialData,
  initialFilters,
}: LogsExplorerProps) {
  const [type, setType] = useState<FilterType>(initialFilters.type);
  const [from, setFrom] = useState(initialFilters.from);
  const [to, setTo] = useState(initialFilters.to);
  const [showDatesMobile, setShowDatesMobile] = useState(
    Boolean(initialFilters.from || initialFilters.to)
  );

  const [items, setItems] = useState<TransactionItem[]>(initialData.items);
  const [nextCursor, setNextCursor] = useState<string | null>(
    initialData.nextCursor
  );
  const [totalCount, setTotalCount] = useState<number>(initialData.totalCount);

  const [isFiltering, startFiltering] = useTransition();
  const [isLoadingMore, startLoadingMore] = useTransition();
  const [isExporting, setIsExporting] = useState(false);

  const hasDateFilter = from !== "" || to !== "";
  const hasActiveFilters = type !== "all" || hasDateFilter;

  async function handleExportPdf() {
    if (isExporting) return;
    setIsExporting(true);

    try {
      const params = new URLSearchParams();
      if (type !== "all") params.set("type", type);
      if (from) params.set("from", from);
      if (to) params.set("to", to);

      const qs = params.toString();
      const response = await fetch(
        qs ? `/api/logs/export?${qs}` : "/api/logs/export",
        {
          method: "GET",
          cache: "no-store",
        }
      );

      if (!response.ok) {
        const body = (await response.json().catch(() => null)) as {
          error?: string;
        } | null;
        throw new Error(body?.error ?? "Failed to export transactions.");
      }

      const payload = (await response.json()) as ExportTransactionsPayload;
      generateTransactionsPdf(payload);

      toast.success("PDF report downloaded", {
        description: `Exported ${payload.summary.count} ${payload.summary.count === 1 ? "transaction" : "transactions"}.`,
      });
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Could not generate PDF report."
      );
    } finally {
      setIsExporting(false);
    }
  }

  function syncUrl(next: { type: FilterType; from: string; to: string }) {
    const params = new URLSearchParams();
    if (next.type !== "all") params.set("type", next.type);
    if (next.from) params.set("from", next.from);
    if (next.to) params.set("to", next.to);
    const qs = params.toString();
    const url = qs ? `/logs?${qs}` : "/logs";
    window.history.replaceState(null, "", url);
  }

  function applyFilters(next: { type: FilterType; from: string; to: string }) {
    setType(next.type);
    setFrom(next.from);
    setTo(next.to);
    syncUrl(next);

    startFiltering(async () => {
      const data = await loadTransactionsPageAction({
        type: next.type,
        from: next.from || undefined,
        to: next.to || undefined,
      });
      setItems(data.items);
      setNextCursor(data.nextCursor);
      setTotalCount(data.totalCount);
    });
  }

  function handleLoadMore() {
    if (!nextCursor || isLoadingMore) return;

    startLoadingMore(async () => {
      const data = await loadTransactionsPageAction({
        type,
        from: from || undefined,
        to: to || undefined,
        cursor: nextCursor,
      });
      setItems((prev) => [...prev, ...data.items]);
      setNextCursor(data.nextCursor);
      setTotalCount(data.totalCount);
    });
  }

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* Filters Card */}
      <Card className="glass-card rounded-2xl border-0">
        <CardContent className="space-y-3.5 p-3.5 sm:p-5">
          {/* Top row: segmented tabs + actions */}
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div
              role="tablist"
              aria-label="Filter by transaction type"
              className="grid w-full grid-cols-3 rounded-xl bg-black/[0.045] p-1 sm:inline-flex sm:w-auto dark:bg-white/[0.06]"
            >
              {FILTER_TABS.map((tab) => {
                const active = type === tab.value;
                return (
                  <button
                    key={tab.value}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    disabled={isFiltering}
                    onClick={() => applyFilters({ type: tab.value, from, to })}
                    className={cn(
                      "rounded-lg px-3.5 py-1.5 text-sm font-medium transition-all active:scale-95",
                      active
                        ? "bg-white text-foreground shadow-xs dark:bg-white/15 dark:text-white"
                        : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            <div className="flex w-full items-center justify-between gap-2 sm:w-auto sm:justify-end">
              {/* Mobile collapsible date toggle */}
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setShowDatesMobile((prev) => !prev)}
                className="h-9 gap-1.5 rounded-xl sm:hidden"
              >
                <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                Date range
                {hasDateFilter && (
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                )}
                <ChevronDown
                  className={cn(
                    "h-3.5 w-3.5 transition-transform",
                    showDatesMobile && "rotate-180"
                  )}
                  aria-hidden="true"
                />
              </Button>

              <div className="flex items-center gap-2">
                {hasActiveFilters && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    disabled={isFiltering}
                    onClick={() =>
                      applyFilters({ type: "all", from: "", to: "" })
                    }
                    className="h-9 gap-1 rounded-xl px-2.5 text-xs text-muted-foreground"
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    Reset
                  </Button>
                )}

                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={isExporting || isFiltering}
                  onClick={handleExportPdf}
                  className="h-9 gap-1.5 rounded-xl bg-background/70 transition-all active:scale-95"
                >
                  {isExporting ? (
                    <>
                      <Loader2
                        className="h-4 w-4 animate-spin"
                        aria-hidden="true"
                      />
                      Exporting...
                    </>
                  ) : (
                    <>
                      <FileDown className="h-4 w-4" aria-hidden="true" />
                      Export PDF
                    </>
                  )}
                </Button>
              </div>
            </div>
          </div>

          {/* Date range filters (always visible on sm+, collapsible on mobile) */}
          <div
            className={cn(
              "grid grid-cols-1 gap-3 sm:grid-cols-2",
              !showDatesMobile && "hidden sm:grid"
            )}
          >
            <div className="space-y-1.5">
              <Label
                htmlFor="filter-from"
                className="flex items-center gap-1.5 text-xs text-muted-foreground"
              >
                <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                From date
              </Label>
              <Input
                id="filter-from"
                type="date"
                value={from}
                max={to || undefined}
                disabled={isFiltering}
                onChange={(e) =>
                  applyFilters({ type, from: e.target.value, to })
                }
                className="h-10 rounded-xl bg-background/70"
              />
            </div>

            <div className="space-y-1.5">
              <Label
                htmlFor="filter-to"
                className="flex items-center gap-1.5 text-xs text-muted-foreground"
              >
                <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                To date
              </Label>
              <Input
                id="filter-to"
                type="date"
                value={to}
                min={from || undefined}
                disabled={isFiltering}
                onChange={(e) =>
                  applyFilters({ type, from, to: e.target.value })
                }
                className="h-10 rounded-xl bg-background/70"
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Results count */}
      <div className="flex items-center justify-between px-1 text-xs text-muted-foreground">
        <span>
          {isFiltering
            ? "Updating..."
            : `Showing ${items.length} of ${totalCount} ${totalCount === 1 ? "transaction" : "transactions"}`}
        </span>
        <span>Asia/Karachi</span>
      </div>

      {/* Ledger list (individual glass cards for clean scannability) */}
      {isFiltering ? (
        <div className="space-y-3">
          {[0, 1, 2, 3, 4].map((n) => (
            <div
              key={n}
              className="glass-card flex items-center justify-between gap-4 rounded-2xl p-4"
            >
              <div className="flex items-center gap-3.5">
                <Skeleton className="h-11 w-11 rounded-2xl" />
                <div className="space-y-2">
                  <Skeleton className="h-4 w-40" />
                  <Skeleton className="h-3.5 w-28" />
                  <Skeleton className="h-3 w-32" />
                </div>
              </div>
              <div className="space-y-2 text-right">
                <Skeleton className="ml-auto h-5 w-24" />
                <Skeleton className="ml-auto h-4 w-20" />
              </div>
            </div>
          ))}
        </div>
      ) : items.length === 0 ? (
        <Card className="glass-card animate-fade-up rounded-3xl border-0">
          <CardContent className="flex flex-col items-center justify-center py-14 text-center">
            <div className="mb-3 flex h-13 w-13 items-center justify-center rounded-2xl bg-muted text-muted-foreground">
              <ReceiptText className="h-6 w-6" aria-hidden="true" />
            </div>
            <p className="text-base font-semibold text-foreground">
              {hasActiveFilters
                ? "No transactions match your filters"
                : "No transactions yet"}
            </p>
            <p className="mt-1 max-w-xs text-xs text-muted-foreground">
              {hasActiveFilters
                ? "Try clearing the date range or switching back to All."
                : "Every salary credit and withdrawal will appear here permanently."}
            </p>
            {hasActiveFilters && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="mt-4 rounded-xl"
                onClick={() => applyFilters({ type: "all", from: "", to: "" })}
              >
                Clear filters
              </Button>
            )}
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {items.map((tx, idx) => (
            <TransactionRow
              key={tx.id}
              transaction={tx}
              variant="card"
              index={idx}
            />
          ))}

          {nextCursor && (
            <div className="flex justify-center pt-3">
              <Button
                type="button"
                variant="outline"
                onClick={handleLoadMore}
                disabled={isLoadingMore}
                className="glass-card h-11 w-full rounded-2xl border-0 font-semibold transition-all hover:shadow-md active:scale-[0.98] sm:w-auto sm:min-w-48"
              >
                {isLoadingMore ? (
                  <>
                    <Loader2
                      className="mr-2 h-4 w-4 animate-spin"
                      aria-hidden="true"
                    />
                    Loading more...
                  </>
                ) : (
                  "Load more transactions"
                )}
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
