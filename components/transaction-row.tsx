import { ArrowDownLeft, ArrowUpRight } from "lucide-react";
import { formatKarachiDateTime, formatPKR } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { TransactionItem } from "@/models/transaction";
import { Badge } from "@/components/ui/badge";

interface TransactionRowProps {
  transaction: TransactionItem;
}

const CATEGORY_LABELS: Record<TransactionItem["category"], string> = {
  salary: "Salary",
  withdrawal: "Withdrawal",
  correction: "Correction",
};

export function TransactionRow({ transaction }: TransactionRowProps) {
  const isCredit = transaction.type === "credit";

  return (
    <div className="flex items-start justify-between gap-3 py-3.5 first:pt-1 last:pb-1">
      <div className="flex min-w-0 items-start gap-3">
        <div
          className={cn(
            "mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-full",
            isCredit
              ? "bg-emerald-500/12 text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-400"
              : "bg-rose-500/12 text-rose-600 dark:bg-rose-500/20 dark:text-rose-400"
          )}
        >
          {isCredit ? (
            <ArrowDownLeft className="h-5 w-5" aria-hidden="true" />
          ) : (
            <ArrowUpRight className="h-5 w-5" aria-hidden="true" />
          )}
        </div>

        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge
              variant="secondary"
              className="h-5 rounded-md px-1.5 text-[11px] font-medium capitalize"
            >
              {CATEGORY_LABELS[transaction.category]}
            </Badge>
            <span className="text-xs text-muted-foreground">
              by {transaction.createdBy.name}
            </span>
          </div>

          {transaction.note ? (
            <p className="break-words text-sm leading-snug text-foreground">
              {transaction.note}
            </p>
          ) : (
            <p className="text-sm text-muted-foreground/80">
              {isCredit ? "Salary added" : "Funds deducted"}
            </p>
          )}

          <p className="text-xs text-muted-foreground">
            {formatKarachiDateTime(transaction.createdAt)}
          </p>
        </div>
      </div>

      <div className="shrink-0 text-right">
        <p
          className={cn(
            "text-sm font-semibold tabular-nums sm:text-base",
            isCredit
              ? "text-emerald-600 dark:text-emerald-400"
              : "text-rose-600 dark:text-rose-400"
          )}
        >
          {isCredit ? "+" : "-"}
          {formatPKR(transaction.amount)}
        </p>
        <p className="mt-0.5 text-xs tabular-nums text-muted-foreground">
          Bal: {formatPKR(transaction.balanceAfter)}
        </p>
      </div>
    </div>
  );
}
