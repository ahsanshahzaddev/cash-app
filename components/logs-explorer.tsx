"use client";

import { useState, useTransition } from "react";
import {
  Calendar,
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
import { Separator } from "@/components/ui/separator";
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

  const [items, setItems] = useState<TransactionItem[]>(initialData.items);
  const [nextCursor, setNextCursor] = useState<string | null>(
    initialData.nextCursor
  );
  const [totalCount, setTotalCount] = useState<number>(initialData.totalCount);

  const [isFiltering, startFiltering] = useTransition();
  const [isLoadingMore, startLoadingMore] = useTransition();
  const [isExporting, setIsExporting] = useState(false);

  const hasActiveFilters = type !== "all" || from !== "" || to !== "";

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
    <div className="space-y-5">
      {/* Filters Card */}
      <Card className="rounded-2xl shadow-xs">
        <CardContent className="space-y-4 p-4 sm:p-5">
          {/* Type segmented tabs */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div
              role="tablist"
              aria-label="Filter by transaction type"
              className="inline-flex rounded-xl bg-muted p-1"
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
                    onClick={() =>
                      applyFilters({ type: tab.value, from, to })
                    }
                    className={cn(
                      "rounded-lg px-3.5 py-1.5 text-sm font-medium transition-all",
                      active
                        ? "bg-background text-foreground shadow-xs"
                        : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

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
                  className="h-9 gap-1.5 text-xs text-muted-foreground"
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
                className="h-9 gap-1.5 rounded-xl"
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

          {/* Date range filters */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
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
                className="h-10 rounded-xl"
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
                className="h-10 rounded-xl"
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
        <span>Timezone: Asia/Karachi</span>
      </div>

      {/* Ledger list */}
      <Card className="rounded-2xl shadow-xs">
        <CardContent className="p-4 sm:p-6">
          {isFiltering ? (
            <div className="space-y-4">
              {[0, 1, 2, 3, 4].map((n) => (
                <div key={n} className="flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <Skeleton className="h-10 w-10 rounded-full" />
                    <div className="space-y-2">
                      <Skeleton className="h-4 w-36" />
                      <Skeleton className="h-3 w-24" />
                    </div>
                  </div>
                  <div className="space-y-2 text-right">
                    <Skeleton className="ml-auto h-4 w-20" />
                    <Skeleton className="ml-auto h-3 w-16" />
                  </div>
                </div>
              ))}
            </div>
          ) : items.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
                <ReceiptText className="h-6 w-6" aria-hidden="true" />
              </div>
              <p className="text-sm font-medium text-foreground">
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
                  className="mt-4"
                  onClick={() =>
                    applyFilters({ type: "all", from: "", to: "" })
                  }
                >
                  Clear filters
                </Button>
              )}
            </div>
          ) : (
            <div>
              {items.map((tx, idx) => (
                <div key={tx.id}>
                  <TransactionRow transaction={tx} />
                  {idx < items.length - 1 && <Separator />}
                </div>
              ))}

              {nextCursor && (
                <div className="mt-5 flex justify-center pt-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleLoadMore}
                    disabled={isLoadingMore}
                    className="w-full rounded-xl sm:w-auto sm:min-w-44"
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
                      "Load more"
                    )}
                  </Button>
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
