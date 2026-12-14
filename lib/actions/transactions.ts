"use server";

import { revalidatePath } from "next/cache";
import bcrypt from "bcryptjs";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import { formatKarachiDateTime, formatPKR } from "@/lib/format";
import {
  transactionFilterSchema,
  transactionInputSchema,
  type TransactionCategory,
  type TransactionInput,
  type TransactionType,
} from "@/lib/validations";
import {
  getTransactionsPage,
  type PaginatedTransactions,
  type TransactionItem,
} from "@/models/transaction";

const MAX_PIN_ATTEMPTS = 5;
const PIN_LOCK_DURATION_MS = 15 * 60 * 1000; // 15 minutes

export type TransactionActionResult =
  | {
      ok: true;
      balance: number;
      transaction: TransactionItem;
    }
  | {
      ok: false;
      code:
        | "UNAUTHORIZED"
        | "VALIDATION_ERROR"
        | "INVALID_PIN"
        | "PIN_LOCKED"
        | "INSUFFICIENT_BALANCE"
        | "SERVER_ERROR";
      error: string;
      attemptsRemaining?: number;
      lockedUntil?: string;
      currentBalance?: number;
    };

class InsufficientBalanceError extends Error {
  currentBalance: number;
  constructor(currentBalance: number) {
    super("Insufficient balance");
    this.currentBalance = currentBalance;
  }
}

async function executeAdminTransaction(
  rawInput: TransactionInput,
  config: {
    type: TransactionType;
    category: TransactionCategory;
  }
): Promise<TransactionActionResult> {
  // 1. Re-check session and role on the server — never trust the client
  const session = await auth();
  if (!session?.user?.id || session.user.role !== "admin") {
    return {
      ok: false,
      code: "UNAUTHORIZED",
      error: "Only the admin can perform this action.",
    };
  }

  // 2. Validate inputs with Zod
  const parsed = transactionInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0];
    return {
      ok: false,
      code: "VALIDATION_ERROR",
      error: firstIssue?.message ?? "Invalid input.",
    };
  }

  const { amount, note, pin } = parsed.data;

  // 3. Fetch admin record fresh from DB to verify role, pinHash, and lockout state
  const adminUser = await db.user.findUnique({
    where: { id: session.user.id },
    select: {
      id: true,
      name: true,
      username: true,
      role: true,
      pinHash: true,
      failedPinAttempts: true,
      pinLockedUntil: true,
    },
  });

  if (!adminUser || adminUser.role !== "admin" || !adminUser.pinHash) {
    return {
      ok: false,
      code: "UNAUTHORIZED",
      error: "Admin PIN is not configured for this account.",
    };
  }

  const now = new Date();

  // 4. Enforce PIN lockout window
  if (adminUser.pinLockedUntil && adminUser.pinLockedUntil > now) {
    return {
      ok: false,
      code: "PIN_LOCKED",
      error: `PIN locked due to too many failed attempts. Try again after ${formatKarachiDateTime(adminUser.pinLockedUntil)}.`,
      lockedUntil: adminUser.pinLockedUntil.toISOString(),
    };
  }

  // 5. Verify PIN against bcrypt hash
  const pinMatches = await bcrypt.compare(pin, adminUser.pinHash);
  if (!pinMatches) {
    const previousAttempts =
      adminUser.pinLockedUntil && adminUser.pinLockedUntil <= now
        ? 0
        : adminUser.failedPinAttempts;
    const nextAttempts = previousAttempts + 1;

    if (nextAttempts >= MAX_PIN_ATTEMPTS) {
      const lockedUntil = new Date(now.getTime() + PIN_LOCK_DURATION_MS);
      await db.user.update({
        where: { id: adminUser.id },
        data: {
          failedPinAttempts: MAX_PIN_ATTEMPTS,
          pinLockedUntil: lockedUntil,
        },
      });

      return {
        ok: false,
        code: "PIN_LOCKED",
        error: `Too many wrong PIN attempts. Locked for 15 minutes until ${formatKarachiDateTime(lockedUntil)}.`,
        attemptsRemaining: 0,
        lockedUntil: lockedUntil.toISOString(),
      };
    }

    await db.user.update({
      where: { id: adminUser.id },
      data: {
        failedPinAttempts: nextAttempts,
        pinLockedUntil: null,
      },
    });

    const remaining = MAX_PIN_ATTEMPTS - nextAttempts;
    return {
      ok: false,
      code: "INVALID_PIN",
      error: `Incorrect PIN. ${remaining} ${remaining === 1 ? "attempt" : "attempts"} remaining.`,
      attemptsRemaining: remaining,
    };
  }

  // 6. PIN is valid: reset failed attempts counter
  if (adminUser.failedPinAttempts > 0 || adminUser.pinLockedUntil !== null) {
    await db.user.update({
      where: { id: adminUser.id },
      data: {
        failedPinAttempts: 0,
        pinLockedUntil: null,
      },
    });
  }

  // 7. Atomically update Account balance and append immutable Transaction record
  try {
    const result = await db.$transaction(async (tx) => {
      // Ensure singleton Account exists
      await tx.account.upsert({
        where: { key: "main" },
        update: {},
        create: { key: "main", balance: 0 },
      });

      let balanceAfter: number;

      if (config.type === "credit") {
        const updatedAccount = await tx.account.update({
          where: { key: "main" },
          data: { balance: { increment: amount } },
          select: { balance: true },
        });
        balanceAfter = updatedAccount.balance;
      } else {
        // Atomic conditional decrement prevents concurrent requests from overdrawing
        const updated = await tx.account.updateMany({
          where: {
            key: "main",
            balance: { gte: amount },
          },
          data: {
            balance: { decrement: amount },
          },
        });

        if (updated.count === 0) {
          const current = await tx.account.findUnique({
            where: { key: "main" },
            select: { balance: true },
          });
          throw new InsufficientBalanceError(current?.balance ?? 0);
        }

        const refreshed = await tx.account.findUniqueOrThrow({
          where: { key: "main" },
          select: { balance: true },
        });
        balanceAfter = refreshed.balance;
      }

      const created = await tx.transaction.create({
        data: {
          type: config.type,
          amount,
          category: config.category,
          note,
          balanceAfter,
          createdById: adminUser.id,
        },
        include: {
          createdBy: {
            select: {
              id: true,
              name: true,
              username: true,
            },
          },
        },
      });

      return {
        balance: balanceAfter,
        transaction: {
          id: created.id,
          type: config.type,
          amount: created.amount,
          category: config.category,
          note: created.note,
          balanceAfter: created.balanceAfter,
          createdAt: created.createdAt.toISOString(),
          createdBy: created.createdBy,
        } satisfies TransactionItem,
      };
    });

    revalidatePath("/dashboard");
    revalidatePath("/logs");

    return {
      ok: true,
      balance: result.balance,
      transaction: result.transaction,
    };
  } catch (error) {
    if (error instanceof InsufficientBalanceError) {
      return {
        ok: false,
        code: "INSUFFICIENT_BALANCE",
        error: `Insufficient balance. Available balance is ${formatPKR(error.currentBalance)}.`,
        currentBalance: error.currentBalance,
      };
    }

    console.error("Transaction failed:", error);
    return {
      ok: false,
      code: "SERVER_ERROR",
      error: "Something went wrong while saving the transaction. Please try again.",
    };
  }
}

export async function addSalary(
  input: TransactionInput
): Promise<TransactionActionResult> {
  return executeAdminTransaction(input, {
    type: "credit",
    category: "salary",
  });
}

export async function deductMoney(
  input: TransactionInput
): Promise<TransactionActionResult> {
  return executeAdminTransaction(input, {
    type: "debit",
    category: "withdrawal",
  });
}

export async function loadTransactionsPageAction(rawParams: {
  type?: "all" | "credit" | "debit";
  from?: string;
  to?: string;
  cursor?: string;
  limit?: number;
}): Promise<PaginatedTransactions> {
  const session = await auth();
  if (!session?.user?.id) {
    throw new Error("Unauthorized");
  }

  const parsed = transactionFilterSchema.safeParse(rawParams);
  if (!parsed.success) {
    return { items: [], nextCursor: null, totalCount: 0 };
  }

  return getTransactionsPage(parsed.data);
}
