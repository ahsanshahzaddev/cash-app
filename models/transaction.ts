import { db } from "@/lib/db";
import { getKarachiMonthStart, parseKarachiDateRange } from "@/lib/format";
import {
  transactionCategorySchema,
  transactionTypeSchema,
  type TransactionCategory,
  type TransactionType,
} from "@/lib/validations";

export interface TransactionItem {
  id: string;
  type: TransactionType;
  amount: number;
  category: TransactionCategory;
  note: string | null;
  balanceAfter: number;
  createdAt: string; // ISO string for clean server -> client serialization
  createdBy: {
    id: string;
    name: string;
    username: string;
  };
}

export interface DashboardSummary {
  balance: number;
  receivedThisMonth: number;
  withdrawnThisMonth: number;
  lastActivityAt: string | null;
  recentTransactions: TransactionItem[];
}

export interface PaginatedTransactions {
  items: TransactionItem[];
  nextCursor: string | null;
  totalCount: number;
}

const TRANSACTION_INCLUDE = {
  createdBy: {
    select: {
      id: true,
      name: true,
      username: true,
    },
  },
} as const;

function serializeTransaction(row: {
  id: string;
  type: string;
  amount: number;
  category: string;
  note: string | null;
  balanceAfter: number;
  createdAt: Date;
  createdBy: { id: string; name: string; username: string };
}): TransactionItem {
  const parsedType = transactionTypeSchema.safeParse(row.type);
  const parsedCategory = transactionCategorySchema.safeParse(row.category);

  return {
    id: row.id,
    type: parsedType.success ? parsedType.data : "credit",
    amount: row.amount,
    category: parsedCategory.success ? parsedCategory.data : "correction",
    note: row.note,
    balanceAfter: row.balanceAfter,
    createdAt: row.createdAt.toISOString(),
    createdBy: {
      id: row.createdBy.id,
      name: row.createdBy.name,
      username: row.createdBy.username,
    },
  };
}

export async function getDashboardSummary(): Promise<DashboardSummary> {
  const monthStart = getKarachiMonthStart();

  const [account, creditAgg, debitAgg, recentRows] = await Promise.all([
    db.account.findUnique({
      where: { key: "main" },
      select: { balance: true },
    }),
    db.transaction.aggregate({
      where: {
        type: "credit",
        createdAt: { gte: monthStart },
      },
      _sum: { amount: true },
    }),
    db.transaction.aggregate({
      where: {
        type: "debit",
        createdAt: { gte: monthStart },
      },
      _sum: { amount: true },
    }),
    db.transaction.findMany({
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      take: 5,
      include: TRANSACTION_INCLUDE,
    }),
  ]);

  const recentTransactions = recentRows.map(serializeTransaction);

  return {
    balance: account?.balance ?? 0,
    receivedThisMonth: creditAgg._sum.amount ?? 0,
    withdrawnThisMonth: debitAgg._sum.amount ?? 0,
    lastActivityAt: recentTransactions[0]?.createdAt ?? null,
    recentTransactions,
  };
}

export async function getTransactionsPage(params: {
  type?: "all" | "credit" | "debit";
  from?: string;
  to?: string;
  cursor?: string;
  limit?: number;
}): Promise<PaginatedTransactions> {
  const limit = Math.min(Math.max(params.limit ?? 15, 1), 50);
  const dateRange = parseKarachiDateRange(params.from, params.to);

  const where: {
    type?: string;
    createdAt?: { gte?: Date; lte?: Date };
  } = {};

  if (params.type && params.type !== "all") {
    where.type = params.type;
  }
  if (dateRange.gte || dateRange.lte) {
    where.createdAt = dateRange;
  }

  const [rows, totalCount] = await Promise.all([
    db.transaction.findMany({
      where,
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      take: limit + 1,
      ...(params.cursor ? { cursor: { id: params.cursor }, skip: 1 } : {}),
      include: TRANSACTION_INCLUDE,
    }),
    db.transaction.count({ where }),
  ]);

  const hasMore = rows.length > limit;
  const pageRows = hasMore ? rows.slice(0, limit) : rows;
  const nextCursor = hasMore ? (pageRows[pageRows.length - 1]?.id ?? null) : null;

  return {
    items: pageRows.map(serializeTransaction),
    nextCursor,
    totalCount,
  };
}
