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
import { Input } from "@/components/ui/input";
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

const QUICK_AMOUNTS = [1000, 5000, 10000, 50000];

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
          className="h-12 rounded-xl bg-emerald-600 text-white shadow-sm hover:bg-emerald-700 dark:bg-emerald-600 dark:hover:bg-emerald-500"
        >
          <ArrowDownLeft className="mr-2 h-5 w-5" aria-hidden="true" />
          Add Salary
        </Button>

        <Button
          type="button"
          size="lg"
          onClick={() => setOpenMode("debit")}
          className="h-12 rounded-xl bg-rose-600 text-white shadow-sm hover:bg-rose-700 dark:bg-rose-600 dark:hover:bg-rose-500"
        >
          <ArrowUpRight className="mr-2 h-5 w-5" aria-hidden="true" />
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
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <span
                className={cn(
                  "flex h-8 w-8 items-center justify-center rounded-full",
                  isCredit
                    ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                    : "bg-rose-500/15 text-rose-600 dark:text-rose-400"
                )}
              >
                {isCredit ? (
                  <ArrowDownLeft className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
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
      <DrawerContent className="px-4 pb-6">
        <DrawerHeader className="px-0 text-left">
          <DrawerTitle className="flex items-center gap-2">
            <span
              className={cn(
                "flex h-8 w-8 items-center justify-center rounded-full",
                isCredit
                  ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                  : "bg-rose-500/15 text-rose-600 dark:text-rose-400"
              )}
            >
              {isCredit ? (
                <ArrowDownLeft className="h-4 w-4" aria-hidden="true" />
              ) : (
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              )}
            </span>
            {title}
          </DrawerTitle>
          <DrawerDescription>{description}</DrawerDescription>
        </DrawerHeader>

        <TransactionForm
          mode={mode}
          currentBalance={currentBalance}
          onSuccess={() => onOpenChange(false)}
        />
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
          className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2.5 text-sm text-destructive"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {/* Amount input */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label htmlFor="tx-amount">Amount (PKR)</Label>
          {parsedAmount > 0 && (
            <span
              className={cn(
                "text-xs font-medium tabular-nums",
                exceedsBalance ? "text-destructive" : "text-muted-foreground"
              )}
            >
              {formatPKR(parsedAmount)}
            </span>
          )}
        </div>

        <div className="relative">
          <span className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-sm font-semibold text-muted-foreground">
            Rs
          </span>
          <Input
            id="tx-amount"
            type="text"
            inputMode="numeric"
            pattern="[0-9]*"
            autoComplete="off"
            placeholder="0"
            value={amountRaw}
            onChange={(e) => handleAmountChange(e.target.value)}
            disabled={isPending}
            className="h-12 pl-10 text-lg font-semibold tabular-nums"
            autoFocus
            required
          />
        </div>

        {/* Quick amount chips */}
        <div className="flex flex-wrap gap-1.5">
          {QUICK_AMOUNTS.map((preset) => (
            <button
              key={preset}
              type="button"
              disabled={isPending}
              onClick={() => handleAmountChange(String(preset))}
              className="rounded-full border bg-secondary/50 px-2.5 py-1 text-xs font-medium text-secondary-foreground transition-colors hover:bg-secondary disabled:opacity-50"
            >
              +{preset.toLocaleString("en-PK")}
            </button>
          ))}
        </div>
      </div>

      {/* Optional note */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <Label htmlFor="tx-note">
            Note <span className="font-normal text-muted-foreground">(optional)</span>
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
          className="resize-none"
        />
      </div>

      {/* Admin PIN (4-6 digits) */}
      <div className="space-y-2">
        <Label htmlFor="tx-pin" className="flex items-center gap-1.5">
          <Lock className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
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
                  className="h-11 w-10 text-base font-semibold sm:w-11"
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
          "h-11 w-full rounded-xl text-white",
          isCredit
            ? "bg-emerald-600 hover:bg-emerald-700"
            : "bg-rose-600 hover:bg-rose-700"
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
