"use server";

import bcrypt from "bcryptjs";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import { formatKarachiDateTime } from "@/lib/format";
import {
  changePasswordSchema,
  changePinSchema,
  type ChangePasswordInput,
  type ChangePinInput,
} from "@/lib/validations";

const BCRYPT_ROUNDS = 12;
const MAX_PIN_ATTEMPTS = 5;
const PIN_LOCK_DURATION_MS = 15 * 60 * 1000;

export type SettingsActionResult =
  | { ok: true; message: string }
  | { ok: false; error: string };

export async function changePasswordAction(
  rawInput: ChangePasswordInput
): Promise<SettingsActionResult> {
  const session = await auth();
  if (!session?.user?.id) {
    return { ok: false, error: "You must be signed in to change your password." };
  }

  const parsed = changePasswordSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid password input.",
    };
  }

  const user = await db.user.findUnique({
    where: { id: session.user.id },
    select: { id: true, passwordHash: true },
  });

  if (!user) {
    return { ok: false, error: "Account not found." };
  }

  const currentMatches = await bcrypt.compare(
    parsed.data.currentPassword,
    user.passwordHash
  );

  if (!currentMatches) {
    return { ok: false, error: "Current password is incorrect." };
  }

  const newHash = await bcrypt.hash(parsed.data.newPassword, BCRYPT_ROUNDS);
  await db.user.update({
    where: { id: user.id },
    data: { passwordHash: newHash },
  });

  return { ok: true, message: "Password updated successfully." };
}

export async function changePinAction(
  rawInput: ChangePinInput
): Promise<SettingsActionResult> {
  const session = await auth();
  if (!session?.user?.id || session.user.role !== "admin") {
    return { ok: false, error: "Only the admin can change the PIN." };
  }

  const parsed = changePinSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid PIN input.",
    };
  }

  const adminUser = await db.user.findUnique({
    where: { id: session.user.id },
    select: {
      id: true,
      role: true,
      passwordHash: true,
      pinHash: true,
      failedPinAttempts: true,
      pinLockedUntil: true,
    },
  });

  if (!adminUser || adminUser.role !== "admin" || !adminUser.pinHash) {
    return { ok: false, error: "Admin PIN is not configured for this account." };
  }

  const now = new Date();
  if (adminUser.pinLockedUntil && adminUser.pinLockedUntil > now) {
    return {
      ok: false,
      error: `PIN is locked due to too many failed attempts. Try again after ${formatKarachiDateTime(adminUser.pinLockedUntil)}.`,
    };
  }

  const passwordMatches = await bcrypt.compare(
    parsed.data.currentPassword,
    adminUser.passwordHash
  );
  if (!passwordMatches) {
    return { ok: false, error: "Current password is incorrect." };
  }

  const oldPinMatches = await bcrypt.compare(
    parsed.data.oldPin,
    adminUser.pinHash
  );
  if (!oldPinMatches) {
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
        error: `Too many wrong PIN attempts. Locked until ${formatKarachiDateTime(lockedUntil)}.`,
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
      error: `Current PIN is incorrect. ${remaining} ${remaining === 1 ? "attempt" : "attempts"} remaining.`,
    };
  }

  const newPinHash = await bcrypt.hash(parsed.data.newPin, BCRYPT_ROUNDS);
  await db.user.update({
    where: { id: adminUser.id },
    data: {
      pinHash: newPinHash,
      failedPinAttempts: 0,
      pinLockedUntil: null,
    },
  });

  return { ok: true, message: "Admin PIN updated successfully." };
}
