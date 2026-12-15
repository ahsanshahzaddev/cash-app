"use server";

import { AuthError, CredentialsSignin } from "next-auth";
import { signIn, signOut } from "@/auth";
import { db } from "@/lib/db";
import { formatKarachiDateTime } from "@/lib/format";
import { loginSchema } from "@/lib/validations";

export interface LoginActionState {
  error: string | null;
  fieldErrors?: {
    username?: string;
    password?: string;
  };
}

export async function loginAction(
  _prevState: LoginActionState,
  formData: FormData
): Promise<LoginActionState> {
  const parsed = loginSchema.safeParse({
    username: formData.get("username"),
    password: formData.get("password"),
  });

  if (!parsed.success) {
    const fieldErrors: LoginActionState["fieldErrors"] = {};
    for (const issue of parsed.error.issues) {
      const field = issue.path[0];
      if (field === "username" && !fieldErrors.username) {
        fieldErrors.username = issue.message;
      }
      if (field === "password" && !fieldErrors.password) {
        fieldErrors.password = issue.message;
      }
    }

    return {
      error: "Please fix the highlighted fields.",
      fieldErrors,
    };
  }

  try {
    await signIn("credentials", {
      username: parsed.data.username,
      password: parsed.data.password,
      redirectTo: "/dashboard",
    });
  } catch (error) {
    if (error instanceof CredentialsSignin && error.code === "account_locked") {
      const user = await db.user.findUnique({
        where: { username: parsed.data.username },
        select: { loginLockedUntil: true },
      });

      if (user?.loginLockedUntil && user.loginLockedUntil > new Date()) {
        return {
          error: `Too many failed login attempts. Try again after ${formatKarachiDateTime(user.loginLockedUntil)}.`,
        };
      }

      return {
        error: "Too many failed login attempts. Please try again in 15 minutes.",
      };
    }

    if (error instanceof AuthError) {
      switch (error.type) {
        case "CredentialsSignin":
          return { error: "Invalid username or password." };
        default:
          return { error: "Unable to sign in right now. Please try again." };
      }
    }
    // Re-throw Next.js redirect errors so navigation succeeds
    throw error;
  }

  return { error: null };
}

export async function logoutAction(): Promise<void> {
  await signOut({ redirectTo: "/login" });
}
