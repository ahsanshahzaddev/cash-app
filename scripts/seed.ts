import { config as loadEnv } from "dotenv";
import path from "path";
import bcrypt from "bcryptjs";
import { PrismaClient } from "@prisma/client";
import { seedEnvSchema } from "../lib/validations";

// Load .env.local first (Next.js convention), then fallback to .env
loadEnv({ path: path.resolve(process.cwd(), ".env.local") });
loadEnv({ path: path.resolve(process.cwd(), ".env") });

const prisma = new PrismaClient();
const BCRYPT_ROUNDS = 12;

async function main() {
  const parsed = seedEnvSchema.safeParse({
    ADMIN_NAME: process.env.ADMIN_NAME,
    ADMIN_USERNAME: process.env.ADMIN_USERNAME,
    ADMIN_PASSWORD: process.env.ADMIN_PASSWORD,
    ADMIN_PIN: process.env.ADMIN_PIN,
    VIEWER_NAME: process.env.VIEWER_NAME,
    VIEWER_USERNAME: process.env.VIEWER_USERNAME,
    VIEWER_PASSWORD: process.env.VIEWER_PASSWORD,
  });

  if (!parsed.success) {
    console.error("Invalid or missing seed environment variables:");
    for (const issue of parsed.error.issues) {
      console.error(`  - ${issue.path.join(".")}: ${issue.message}`);
    }
    process.exit(1);
  }

  const env = parsed.data;

  if (env.ADMIN_USERNAME === env.VIEWER_USERNAME) {
    console.error("ADMIN_USERNAME and VIEWER_USERNAME must be different.");
    process.exit(1);
  }

  const [adminPasswordHash, adminPinHash, viewerPasswordHash] =
    await Promise.all([
      bcrypt.hash(env.ADMIN_PASSWORD, BCRYPT_ROUNDS),
      bcrypt.hash(env.ADMIN_PIN, BCRYPT_ROUNDS),
      bcrypt.hash(env.VIEWER_PASSWORD, BCRYPT_ROUNDS),
    ]);

  const admin = await prisma.user.upsert({
    where: { username: env.ADMIN_USERNAME },
    update: {
      name: env.ADMIN_NAME,
      passwordHash: adminPasswordHash,
      role: "admin",
      pinHash: adminPinHash,
    },
    create: {
      name: env.ADMIN_NAME,
      username: env.ADMIN_USERNAME,
      passwordHash: adminPasswordHash,
      role: "admin",
      pinHash: adminPinHash,
      failedPinAttempts: 0,
      pinLockedUntil: null,
    },
    select: { id: true, name: true, username: true, role: true },
  });

  const viewer = await prisma.user.upsert({
    where: { username: env.VIEWER_USERNAME },
    update: {
      name: env.VIEWER_NAME,
      passwordHash: viewerPasswordHash,
      role: "viewer",
      pinHash: null,
    },
    create: {
      name: env.VIEWER_NAME,
      username: env.VIEWER_USERNAME,
      passwordHash: viewerPasswordHash,
      role: "viewer",
      pinHash: null,
      failedPinAttempts: 0,
      pinLockedUntil: null,
    },
    select: { id: true, name: true, username: true, role: true },
  });

  const account = await prisma.account.upsert({
    where: { key: "main" },
    update: {},
    create: {
      key: "main",
      balance: 0,
    },
    select: { key: true, balance: true },
  });

  console.log("Seeded users successfully:");
  console.log(`  - ${admin.role}: ${admin.name} (@${admin.username})`);
  console.log(`  - ${viewer.role}: ${viewer.name} (@${viewer.username})`);
  console.log(`  - account: ${account.key} (balance: Rs ${account.balance})`);
}

main()
  .catch((error) => {
    console.error("Seed failed:", error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
