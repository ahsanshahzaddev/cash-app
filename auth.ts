import NextAuth, { CredentialsSignin } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { authConfig } from "@/auth.config";
import { db } from "@/lib/db";
import { loginSchema } from "@/lib/validations";
import { findUserForAuth } from "@/models/user";

const MAX_LOGIN_ATTEMPTS = 5;
const LOGIN_LOCK_DURATION_MS = 15 * 60 * 1000; // 15 minutes

class AccountLockedError extends CredentialsSignin {
  code = "account_locked";
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  providers: [
    Credentials({
      name: "Credentials",
      credentials: {
        username: { label: "Username", type: "text" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        const parsed = loginSchema.safeParse(credentials);
        if (!parsed.success) {
          return null;
        }

        const { username, password } = parsed.data;
        const user = await findUserForAuth(username);
        if (!user) {
          return null;
        }

        const now = new Date();

        // Enforce per-username lockout window (15 minutes after 5 failed attempts)
        if (user.loginLockedUntil && user.loginLockedUntil > now) {
          throw new AccountLockedError();
        }

        const passwordMatches = await bcrypt.compare(
          password,
          user.passwordHash
        );

        if (!passwordMatches) {
          const previousAttempts =
            user.loginLockedUntil && user.loginLockedUntil <= now
              ? 0
              : user.failedLoginAttempts;
          const nextAttempts = previousAttempts + 1;

          if (nextAttempts >= MAX_LOGIN_ATTEMPTS) {
            const lockedUntil = new Date(
              now.getTime() + LOGIN_LOCK_DURATION_MS
            );
            await db.user.update({
              where: { id: user.id },
              data: {
                failedLoginAttempts: MAX_LOGIN_ATTEMPTS,
                loginLockedUntil: lockedUntil,
              },
            });
            throw new AccountLockedError();
          }

          await db.user.update({
            where: { id: user.id },
            data: {
              failedLoginAttempts: nextAttempts,
              loginLockedUntil: null,
            },
          });

          return null;
        }

        // Reset failed login counter on successful sign-in
        if (user.failedLoginAttempts > 0 || user.loginLockedUntil !== null) {
          await db.user.update({
            where: { id: user.id },
            data: {
              failedLoginAttempts: 0,
              loginLockedUntil: null,
            },
          });
        }

        // Only return client-safe fields (never passwordHash or pinHash)
        return {
          id: user.id,
          name: user.name,
          username: user.username,
          role: user.role,
        };
      },
    }),
  ],
});
