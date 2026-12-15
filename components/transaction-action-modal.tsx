"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { REGEXP_ONLY_DIGITS } from "input-otp";
import {
  AlertCircle,
  ArrowDownLeft,
  ArrowUpRight,
  Loader2,
  Lock,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { useMediaQuery } from "@/hooks/use-media-query";
import { addSalary, deductMoney } from "@/lib/actions/transactions";
import { formatPKR } from "@/lib/format";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";
import {
  InputOTP,
  InputOTPGroup,
  InputOTPSlot,
} from "@/components/ui/input-otp";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

type ActionMode = "credit" | "debit";

interface TransactionActionButtonsProps {
  currentBalance: number;
}

const QUICK_AMOUNTS = [
  { label: "1k", value: 1000 },
  { label: "5k", value: 5000 },
  { label: "10k", value: 10000 },
  { label: "50k", value: 50000 },
];

export function TransactionActionButtons({
  currentBalance,
}: TransactionActionButtonsProps) {
  const [openMode, setOpenMode] = useState<ActionMode | null>(null);

  return (
    <>
      <div className="grid grid-cols-2 gap-3">
        <Button
          type="button"
          size="lg"
          onClick={() => setOpenMode("credit")}
          className="h-12 rounded-2xl bg-gradient-to-r from-emerald-500 to-emerald-600 font-semibold text-white shadow-lg shadow-emerald-950/30 transition-all hover:from-emerald-400 hover:to-emerald-500 active:scale-[0.97]"
        >
          <ArrowDownLeft className="mr-1.5 h-5 w-5" aria-hidden="true" />
          Add Salary
        </Button>

        <Button
          type="button"
          size="lg"
          onClick={() => setOpenMode("debit")}
          className="h-12 rounded-2xl bg-gradient-to-r from-rose-500 to-rose-600 font-semibold text-white shadow-lg shadow-rose-950/30 transition-all hover:from-rose-400 hover:to-rose-500 active:scale-[0.97]"
        >
          <ArrowUpRight className="mr-1.5 h-5 w-5" aria-hidden="true" />
          Deduct
        </Button>
      </div>

      {openMode && (
        <TransactionActionModal
          mode={openMode}
          currentBalance={currentBalance}
          open={Boolean(openMode)}
          onOpenChange={(isOpen) => {
            if (!isOpen) setOpenMode(null);
          }}
        />
      )}
    </>
  );
}

interface TransactionActionModalProps {
  mode: ActionMode;
  currentBalance: number;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

function TransactionActionModal({
  mode,
  currentBalance,
  open,
  onOpenChange,
}: TransactionActionModalProps) {
  const isDesktop = useMediaQuery("(min-width: 768px)");
  const isCredit = mode === "credit";

  const title = isCredit ? "Add Salary" : "Deduct Money";
  const description = isCredit
    ? "Record incoming salary into the ledger."
    : `Available balance: ${formatPKR(currentBalance)}`;

  if (isDesktop) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="rounded-3xl sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2.5">
              <span
                className={cn(
                  "flex h-9 w-9 items-center justify-center rounded-xl",
                  isCredit
                    ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                    : "bg-rose-500/15 text-rose-600 dark:text-rose-400"
                )}
              >
                {isCredit ? (
                  <ArrowDownLeft className="h-5 w-5" aria-hidden="true" />
                ) : (
                  <ArrowUpRight className="h-5 w-5" aria-hidden="true" />
                )}
              </span>
              {title}
            </DialogTitle>
            <DialogDescription>{description}</DialogDescription>
          </DialogHeader>

          <TransactionForm
            mode={mode}
            currentBalance={currentBalance}
            onSuccess={() => onOpenChange(false)}
          />
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent className="max-h-[90dvh] rounded-t-3xl px-5 pb-[calc(1.5rem+env(safe-area-inset-bottom))]">
        <DrawerHeader className="px-0 pb-2 text-left">
          <DrawerTitle className="flex items-center gap-2.5 text-lg">
            <span
              className={cn(
                "flex h-9 w-9 items-center justify-center rounded-xl",
                isCredit
                  ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                  : "bg-rose-500/15 text-rose-600 dark:text-rose-400"
              )}
            >
              {isCredit ? (
                <ArrowDownLeft className="h-5 w-5" aria-hidden="true" />
              ) : (
                <ArrowUpRight className="h-5 w-5" aria-hidden="true" />
              )}
            </span>
            {title}
          </DrawerTitle>
          <DrawerDescription>{description}</DrawerDescription>
        </DrawerHeader>

        <div className="overflow-y-auto pt-2">
          <TransactionForm
            mode={mode}
            currentBalance={currentBalance}
            onSuccess={() => onOpenChange(false)}
          />
        </div>
      </DrawerContent>
    </Drawer>
  );
}

interface TransactionFormProps {
  mode: ActionMode;
  currentBalance: number;
  onSuccess: () => void;
}

function TransactionForm({
  mode,
  currentBalance,
  onSuccess,
}: TransactionFormProps) {
  const router = useRouter();
  const [amountRaw, setAmountRaw] = useState("");
  const [note, setNote] = useState("");
  const [pin, setPin] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const isCredit = mode === "credit";
  const parsedAmount = amountRaw ? Number.parseInt(amountRaw, 10) : 0;
  const exceedsBalance = !isCredit && parsedAmount > currentBalance;

  function handleAmountChange(value: string) {
    const digitsOnly = value.replace(/\D/g, "").slice(0, 9);
    setAmountRaw(digitsOnly);
    if (error) setError(null);
  }

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);

    if (!parsedAmount || parsedAmount <= 0) {
      setError("Enter an amount greater than Rs 0.");
      return;
    }

    if (exceedsBalance) {
      setError(
        `Insufficient balance. Available balance is ${formatPKR(currentBalance)}.`
      );
      return;
    }

    if (!/^\d{4,6}$/.test(pin)) {
      setError("Enter your 4 to 6 digit admin PIN.");
      return;
    }

    startTransition(async () => {
      const action = isCredit ? addSalary : deductMoney;
      const result = await action({
        amount: parsedAmount,
        note: note.trim() || undefined,
        pin,
      });

      if (!result.ok) {
        setError(result.error);
        if (result.code === "INVALID_PIN" || result.code === "PIN_LOCKED") {
          setPin("");
        }
        return;
      }

      toast.success(
        isCredit
          ? `Added ${formatPKR(result.transaction.amount)}`
          : `Deducted ${formatPKR(result.transaction.amount)}`,
        {
          description: `New balance: ${formatPKR(result.balance)}`,
        }
      );

      onSuccess();
      router.refresh();
    });
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-destructive/30 bg-destructive/10 px-3.5 py-2.5 text-sm text-destructive"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {/* Fintech Hero Amount Input */}
      <div className="space-y-2.5 rounded-2xl border bg-muted/40 p-3.5">
        <div className="flex items-center justify-between">
          <Label
            htmlFor="tx-amount"
            className="text-xs font-medium text-muted-foreground"
          >
            Amount (PKR)
          </Label>
          {parsedAmount > 0 && (
            <span
              className={cn(
                "text-xs font-semibold tabular-nums",
                exceedsBalance ? "text-destructive" : "text-muted-foreground"
              )}
            >
              {exceedsBalance ? "Exceeds balance" : formatPKR(parsedAmount)}
            </span>
          )}
        </div>

        <div className="relative flex items-center">
          <span className="pointer-events-none mr-1.5 text-xl font-semibold text-muted-foreground">
            Rs
          </span>
          <input
            id="tx-amount"
            type="text"
            inputMode="numeric"
            pattern="[0-9]*"
            autoComplete="off"
            placeholder="0"
            value={amountRaw}
            onChange={(e) => handleAmountChange(e.target.value)}
            disabled={isPending}
            autoFocus
            required
            className="w-full bg-transparent text-3xl font-bold tracking-tight tabular-nums outline-none placeholder:text-muted-foreground/40 disabled:opacity-50"
          />
          {amountRaw && (
            <button
              type="button"
              onClick={() => handleAmountChange("")}
              aria-label="Clear amount"
              className="ml-2 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-muted text-muted-foreground transition-colors hover:bg-muted-foreground/20 active:scale-90"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
        </div>

        {/* Quick amount chips */}
        <div className="flex flex-wrap gap-1.5 pt-1">
          {QUICK_AMOUNTS.map((preset) => (
            <button
              key={preset.value}
              type="button"
              disabled={isPending}
              onClick={() => handleAmountChange(String(preset.value))}
              className="rounded-full border bg-background/80 px-3 py-1 text-xs font-semibold text-foreground shadow-2xs transition-all hover:bg-background active:scale-95 disabled:opacity-50"
            >
              Rs {preset.label}
            </button>
          ))}
          {!isCredit && currentBalance > 0 && (
            <button
              type="button"
              disabled={isPending}
              onClick={() => handleAmountChange(String(currentBalance))}
              className="rounded-full border border-rose-500/30 bg-rose-500/10 px-3 py-1 text-xs font-semibold text-rose-600 transition-all hover:bg-rose-500/15 active:scale-95 disabled:opacity-50 dark:text-rose-400"
            >
              Max
            </button>
          )}
        </div>
      </div>

      {/* Optional note */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <Label htmlFor="tx-note" className="text-xs font-medium">
            Note{" "}
            <span className="font-normal text-muted-foreground">(optional)</span>
          </Label>
          <span className="text-[11px] tabular-nums text-muted-foreground">
            {note.length}/200
          </span>
        </div>
        <Textarea
          id="tx-note"
          rows={2}
          maxLength={200}
          placeholder={
            isCredit
              ? "e.g. December salary"
              : "e.g. Groceries, utility bill, cash withdrawal"
          }
          value={note}
          onChange={(e) => setNote(e.target.value)}
          disabled={isPending}
          className="resize-none rounded-xl"
        />
      </div>

      {/* Admin PIN (4-6 digits) */}
      <div className="space-y-2">
        <Label
          htmlFor="tx-pin"
          className="flex items-center gap-1.5 text-xs font-medium"
        >
          <Lock
            className="h-3.5 w-3.5 text-muted-foreground"
            aria-hidden="true"
          />
          Admin PIN (4–6 digits)
        </Label>
        <div className="flex justify-center">
          <InputOTP
            id="tx-pin"
            maxLength={6}
            pattern={REGEXP_ONLY_DIGITS}
            inputMode="numeric"
            value={pin}
            onChange={(val) => {
              setPin(val);
              if (error) setError(null);
            }}
            disabled={isPending}
          >
            <InputOTPGroup>
              {[0, 1, 2, 3, 4, 5].map((index) => (
                <InputOTPSlot
                  key={index}
                  index={index}
                  className="h-12 w-10 text-base font-semibold sm:w-11"
                />
              ))}
            </InputOTPGroup>
          </InputOTP>
        </div>
      </div>

      <Button
        type="submit"
        size="lg"
        disabled={isPending || !parsedAmount || pin.length < 4}
        className={cn(
          "h-12 w-full rounded-2xl text-base font-semibold text-white shadow-md transition-all active:scale-[0.98]",
          isCredit
            ? "bg-gradient-to-r from-emerald-500 to-emerald-600 hover:from-emerald-600 hover:to-emerald-700"
            : "bg-gradient-to-r from-rose-500 to-rose-600 hover:from-rose-600 hover:to-rose-700"
        )}
      >
        {isPending ? (
          <>
            <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
            Saving...
          </>
        ) : isCredit ? (
          `Confirm Add ${parsedAmount > 0 ? formatPKR(parsedAmount) : ""}`
        ) : (
          `Confirm Deduct ${parsedAmount > 0 ? formatPKR(parsedAmount) : ""}`
        )}
      </Button>
    </form>
  );
}
