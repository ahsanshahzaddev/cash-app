"use client";

import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { formatPKR } from "@/lib/format";
import { TransactionActionButtons } from "@/components/transaction-action-modal";

interface BalanceCardProps {
  balance: number;
  isAdmin: boolean;
}

export function BalanceCard({ balance, isAdmin }: BalanceCardProps) {
  const [hidden, setHidden] = useState(false);

  return (
    <section
      aria-label="Account balance"
      className="animate-scale-in relative overflow-hidden rounded-3xl bg-gradient-to-br from-zinc-900 via-zinc-900 to-emerald-950 p-6 text-zinc-50 shadow-xl shadow-zinc-950/15 ring-1 ring-white/15 sm:p-8 dark:shadow-black/40"
    >
      {/* Subtle decorative ambient orbs */}
      <div
        aria-hidden="true"
        className="animate-float-slow pointer-events-none absolute -top-20 -right-16 h-56 w-56 rounded-full bg-emerald-500/22 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 -left-16 h-52 w-52 rounded-full bg-sky-500/15 blur-3xl"
      />

      <div className="relative z-10">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.8)]" />
            <p className="text-xs font-medium tracking-wider text-zinc-300 uppercase">
              Available Balance
            </p>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setHidden((prev) => !prev)}
              aria-label={hidden ? "Show balance" : "Hide balance"}
              className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-zinc-200 transition-all hover:bg-white/15 active:scale-90"
            >
              {hidden ? (
                <Eye className="h-4 w-4" aria-hidden="true" />
              ) : (
                <EyeOff className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
            <span className="rounded-full border border-white/15 bg-white/10 px-2.5 py-1 text-[11px] font-semibold tracking-wide text-zinc-100 backdrop-blur-md">
              PKR
            </span>
          </div>
        </div>

        <div className="mt-4">
          <p className="text-4xl font-bold tracking-tight tabular-nums sm:text-5xl">
            {hidden ? "Rs ••••••" : formatPKR(balance)}
          </p>
        </div>

        {isAdmin && (
          <div className="mt-6">
            <TransactionActionButtons currentBalance={balance} />
          </div>
        )}
      </div>
    </section>
  );
}
