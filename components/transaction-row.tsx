import {
  ArrowDownLeft,
  ArrowUpRight,
  Clock,
  Landmark,
  SlidersHorizontal,
} from "lucide-react";
import { formatKarachiDateTime, formatPKR } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { TransactionItem } from "@/models/transaction";

interface TransactionRowProps {
  transaction: TransactionItem;
  variant?: "row" | "card";
  index?: number;
}

const CATEGORY_META: Record<
  TransactionItem["category"],
  {
    label: string;
    defaultTitle: string;
    badgeClass: string;
  }
> = {
  salary: {
    label: "Salary",
    defaultTitle: "Salary Deposit",
    badgeClass:
      "bg-emerald-500/10 text-emerald-700 ring-1 ring-emerald-500/20 dark:bg-emerald-500/15 dark:text-emerald-300",
  },
  withdrawal: {
    label: "Withdrawal",
    defaultTitle: "Cash Withdrawal",
    badgeClass:
      "bg-rose-500/10 text-rose-700 ring-1 ring-rose-500/20 dark:bg-rose-500/15 dark:text-rose-300",
  },
  correction: {
    label: "Correction",
    defaultTitle: "Balance Adjustment",
    badgeClass:
      "bg-amber-500/10 text-amber-700 ring-1 ring-amber-500/20 dark:bg-amber-500/15 dark:text-amber-300",
  },
};

function CategoryIcon({
  category,
  isCredit,
}: {
  category: TransactionItem["category"];
  isCredit: boolean;
}) {
  if (category === "salary") {
    return <Landmark className="h-5 w-5" aria-hidden="true" />;
  }
  if (category === "correction") {
    return <SlidersHorizontal className="h-4.5 w-4.5" aria-hidden="true" />;
  }
  return isCredit ? (
    <ArrowDownLeft className="h-5 w-5" aria-hidden="true" />
  ) : (
    <ArrowUpRight className="h-5 w-5" aria-hidden="true" />
  );
}

export function TransactionRow({
  transaction,
  variant = "row",
  index = 0,
}: TransactionRowProps) {
  const isCredit = transaction.type === "credit";
  const meta = CATEGORY_META[transaction.category];
  const title = transaction.note?.trim() || meta.defaultTitle;
  const initial = (transaction.createdBy.name.trim()[0] ?? "U").toUpperCase();
  const delayMs = Math.min(index, 8) * 35;

  const isCard = variant === "card";

  return (
    <div
      style={{ animationDelay: `${delayMs}ms` }}
      className={cn(
        "animate-fade-up group flex items-start justify-between gap-3.5 transition-all duration-200",
        isCard
          ? "glass-card rounded-2xl p-4 hover:-translate-y-0.5 hover:shadow-md active:scale-[0.99] sm:p-4.5"
          : "-mx-2 rounded-xl px-2 py-3.5 hover:bg-black/[0.025] dark:hover:bg-white/[0.035]"
      )}
    >
      {/* Left: Icon + Content */}
      <div className="flex min-w-0 items-start gap-3.5">
        <div
          className={cn(
            "mt-0.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl transition-transform duration-200 group-hover:scale-105",
            isCredit
              ? "bg-emerald-500/12 text-emerald-600 ring-1 ring-emerald-500/20 dark:bg-emerald-500/18 dark:text-emerald-400"
              : "bg-rose-500/12 text-rose-600 ring-1 ring-rose-500/20 dark:bg-rose-500/18 dark:text-rose-400"
          )}
        >
          <CategoryIcon category={transaction.category} isCredit={isCredit} />
        </div>

        <div className="min-w-0 space-y-1.5">
          {/* Primary title (Note if present, otherwise clean category title) */}
          <p className="break-words text-[15px] font-semibold leading-snug tracking-tight text-foreground">
            {title}
          </p>

          {/* Metadata pills: Category + Actor */}
          <div className="flex flex-wrap items-center gap-1.5">
            <span
              className={cn(
                "inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-semibold tracking-tight",
                meta.badgeClass
              )}
            >
              {meta.label}
            </span>

            <span className="inline-flex items-center gap-1 rounded-full bg-muted/80 py-0.5 pr-2 pl-1 text-[11px] font-medium text-muted-foreground">
              <span className="flex h-4 w-4 items-center justify-center rounded-full bg-foreground/10 text-[9px] font-bold text-foreground">
                {initial}
              </span>
              {transaction.createdBy.name}
            </span>
          </div>

          {/* Timestamp */}
          <p className="flex items-center gap-1 text-[11.5px] font-medium text-muted-foreground/90">
            <Clock className="h-3 w-3 shrink-0 opacity-70" aria-hidden="true" />
            <span>{formatKarachiDateTime(transaction.createdAt)}</span>
          </p>
        </div>
      </div>

      {/* Right: Amount + Balance After */}
      <div className="shrink-0 text-right">
        <p
          className={cn(
            "text-base font-bold tracking-tight tabular-nums sm:text-lg",
            isCredit
              ? "text-emerald-600 dark:text-emerald-400"
              : "text-rose-600 dark:text-rose-400"
          )}
        >
          {isCredit ? "+" : "-"}
          {formatPKR(transaction.amount)}
        </p>

        <p className="mt-1 inline-flex items-center rounded-md bg-muted/70 px-1.5 py-0.5 font-mono text-[11px] font-medium tabular-nums text-muted-foreground">
          {formatPKR(transaction.balanceAfter)}
        </p>
      </div>
    </div>
  );
}
