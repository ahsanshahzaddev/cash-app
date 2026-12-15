import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

/**
 * Resolves and sanitizes the MongoDB connection string from DATABASE_URL
 * (with MONGODB_URI fallback) so stray quotes or whitespace in hosting dashboards
 * never break Prisma datasource validation.
 */
function resolveDatabaseUrl(): string | undefined {
  const raw = process.env.DATABASE_URL ?? process.env.MONGODB_URI;
  if (!raw) return undefined;

  let cleaned = raw.trim();
  // Strip accidental "DATABASE_URL=" or "MONGODB_URI=" prefix pasted into a value field
  cleaned = cleaned.replace(/^(DATABASE_URL|MONGODB_URI)\s*=\s*/i, "");
  // Strip surrounding single or double quotes
  if (
    (cleaned.startsWith('"') && cleaned.endsWith('"')) ||
    (cleaned.startsWith("'") && cleaned.endsWith("'"))
  ) {
    cleaned = cleaned.slice(1, -1).trim();
  }
  return cleaned || undefined;
}

/**
 * Cached PrismaClient singleton safe for Next.js hot reload & serverless environments.
 */
function createPrismaClient(): PrismaClient {
  const url = resolveDatabaseUrl();
  return new PrismaClient({
    ...(url ? { datasources: { db: { url } } } : {}),
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
  });
}

export const db = globalForPrisma.prisma ?? createPrismaClient();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = db;
}
