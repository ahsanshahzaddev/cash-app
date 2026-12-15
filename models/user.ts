import { db } from "@/lib/db";
import { userRoleSchema, type UserRole } from "@/lib/validations";

export type { UserRole };

/**
 * Public/client-safe user representation.
 * Explicitly omits passwordHash and pinHash so hashes are never sent to the client.
 */
export interface SafeUser {
  id: string;
  name: string;
  username: string;
  role: UserRole;
  failedPinAttempts: number;
  pinLockedUntil: Date | null;
  createdAt: Date;
}

export interface AuthUserRecord {
  id: string;
  name: string;
  username: string;
  passwordHash: string;
  role: UserRole;
  failedLoginAttempts: number;
  loginLockedUntil: Date | null;
}

const SAFE_USER_SELECT = {
  id: true,
  name: true,
  username: true,
  role: true,
  failedPinAttempts: true,
  pinLockedUntil: true,
  createdAt: true,
} as const;

function parseRole(role: string): UserRole {
  const parsed = userRoleSchema.safeParse(role);
  return parsed.success ? parsed.data : "viewer";
}

/**
 * Server-only lookup used strictly during credential verification.
 * Do not return this object directly to client components or API responses.
 */
export async function findUserForAuth(
  username: string
): Promise<AuthUserRecord | null> {
  const user = await db.user.findUnique({
    where: { username: username.trim().toLowerCase() },
    select: {
      id: true,
      name: true,
      username: true,
      passwordHash: true,
      role: true,
      failedLoginAttempts: true,
      loginLockedUntil: true,
    },
  });

  if (!user) return null;

  return {
    id: user.id,
    name: user.name,
    username: user.username,
    passwordHash: user.passwordHash,
    role: parseRole(user.role),
    failedLoginAttempts: user.failedLoginAttempts,
    loginLockedUntil: user.loginLockedUntil,
  };
}

/**
 * Fetches a user by ID without ever selecting passwordHash or pinHash.
 */
export async function findSafeUserById(id: string): Promise<SafeUser | null> {
  const user = await db.user.findUnique({
    where: { id },
    select: SAFE_USER_SELECT,
  });

  if (!user) return null;

  return {
    ...user,
    role: parseRole(user.role),
  };
}
