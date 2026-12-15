"use client";

import { useState, useTransition } from "react";
import { REGEXP_ONLY_DIGITS } from "input-otp";
import { AlertCircle, KeyRound, Loader2, Shield } from "lucide-react";
import { toast } from "sonner";
import {
  changePasswordAction,
  changePinAction,
} from "@/lib/actions/settings";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  InputOTP,
  InputOTPGroup,
  InputOTPSlot,
} from "@/components/ui/input-otp";
import { Label } from "@/components/ui/label";

export function ChangePasswordForm() {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);

    startTransition(async () => {
      const result = await changePasswordAction({
        currentPassword,
        newPassword,
        confirmPassword,
      });

      if (!result.ok) {
        setError(result.error);
        return;
      }

      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      toast.success(result.message);
    });
  }

  return (
    <Card className="glass-card rounded-3xl border-0">
      <CardHeader>
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <KeyRound className="h-4.5 w-4.5" aria-hidden="true" />
          </div>
          <div>
            <CardTitle className="text-base font-semibold">
              Change Password
            </CardTitle>
            <CardDescription>
              Update your account sign-in password (minimum 8 characters).
            </CardDescription>
          </div>
        </div>
      </CardHeader>

      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2.5 text-sm text-destructive"
            >
              <AlertCircle
                className="mt-0.5 h-4 w-4 shrink-0"
                aria-hidden="true"
              />
              <span>{error}</span>
            </div>
          )}

          <div className="space-y-1.5">
            <Label htmlFor="pw-current">Current password</Label>
            <Input
              id="pw-current"
              type="password"
              autoComplete="current-password"
              value={currentPassword}
              onChange={(e) => {
                setCurrentPassword(e.target.value);
                if (error) setError(null);
              }}
              disabled={isPending}
              required
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="pw-new">New password</Label>
              <Input
                id="pw-new"
                type="password"
                autoComplete="new-password"
                minLength={8}
                value={newPassword}
                onChange={(e) => {
                  setNewPassword(e.target.value);
                  if (error) setError(null);
                }}
                disabled={isPending}
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="pw-confirm">Confirm new password</Label>
              <Input
                id="pw-confirm"
                type="password"
                autoComplete="new-password"
                minLength={8}
                value={confirmPassword}
                onChange={(e) => {
                  setConfirmPassword(e.target.value);
                  if (error) setError(null);
                }}
                disabled={isPending}
                required
              />
            </div>
          </div>

          <Button
            type="submit"
            disabled={
              isPending || !currentPassword || !newPassword || !confirmPassword
            }
            className="rounded-xl"
          >
            {isPending ? (
              <>
                <Loader2
                  className="mr-2 h-4 w-4 animate-spin"
                  aria-hidden="true"
                />
                Updating...
              </>
            ) : (
              "Update password"
            )}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}

export function ChangePinForm() {
  const [currentPassword, setCurrentPassword] = useState("");
  const [oldPin, setOldPin] = useState("");
  const [newPin, setNewPin] = useState("");
  const [confirmPin, setConfirmPin] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);

    startTransition(async () => {
      const result = await changePinAction({
        currentPassword,
        oldPin,
        newPin,
        confirmPin,
      });

      if (!result.ok) {
        setError(result.error);
        setOldPin("");
        return;
      }

      setCurrentPassword("");
      setOldPin("");
      setNewPin("");
      setConfirmPin("");
      toast.success(result.message);
    });
  }

  return (
    <Card className="glass-card rounded-3xl border-0">
      <CardHeader>
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/12 text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-400">
            <Shield className="h-4.5 w-4.5" aria-hidden="true" />
          </div>
          <div>
            <CardTitle className="text-base font-semibold">
              Change Admin PIN
            </CardTitle>
            <CardDescription>
              Requires your current password and current 4–6 digit PIN.
            </CardDescription>
          </div>
        </div>
      </CardHeader>

      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-5">
          {error && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2.5 text-sm text-destructive"
            >
              <AlertCircle
                className="mt-0.5 h-4 w-4 shrink-0"
                aria-hidden="true"
              />
              <span>{error}</span>
            </div>
          )}

          <div className="space-y-1.5">
            <Label htmlFor="pin-current-password">Current password</Label>
            <Input
              id="pin-current-password"
              type="password"
              autoComplete="current-password"
              value={currentPassword}
              onChange={(e) => {
                setCurrentPassword(e.target.value);
                if (error) setError(null);
              }}
              disabled={isPending}
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="pin-old">Current PIN (4–6 digits)</Label>
            <InputOTP
              id="pin-old"
              maxLength={6}
              pattern={REGEXP_ONLY_DIGITS}
              inputMode="numeric"
              value={oldPin}
              onChange={(val) => {
                setOldPin(val);
                if (error) setError(null);
              }}
              disabled={isPending}
            >
              <InputOTPGroup>
                {[0, 1, 2, 3, 4, 5].map((index) => (
                  <InputOTPSlot
                    key={index}
                    index={index}
                    className="h-10 w-10 text-base font-semibold"
                  />
                ))}
              </InputOTPGroup>
            </InputOTP>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="pin-new">New PIN (4–6 digits)</Label>
              <InputOTP
                id="pin-new"
                maxLength={6}
                pattern={REGEXP_ONLY_DIGITS}
                inputMode="numeric"
                value={newPin}
                onChange={(val) => {
                  setNewPin(val);
                  if (error) setError(null);
                }}
                disabled={isPending}
              >
                <InputOTPGroup>
                  {[0, 1, 2, 3, 4, 5].map((index) => (
                    <InputOTPSlot
                      key={index}
                      index={index}
                      className="h-10 w-9 text-base font-semibold sm:w-10"
                    />
                  ))}
                </InputOTPGroup>
              </InputOTP>
            </div>

            <div className="space-y-2">
              <Label htmlFor="pin-confirm">Confirm new PIN</Label>
              <InputOTP
                id="pin-confirm"
                maxLength={6}
                pattern={REGEXP_ONLY_DIGITS}
                inputMode="numeric"
                value={confirmPin}
                onChange={(val) => {
                  setConfirmPin(val);
                  if (error) setError(null);
                }}
                disabled={isPending}
              >
                <InputOTPGroup>
                  {[0, 1, 2, 3, 4, 5].map((index) => (
                    <InputOTPSlot
                      key={index}
                      index={index}
                      className="h-10 w-9 text-base font-semibold sm:w-10"
                    />
                  ))}
                </InputOTPGroup>
              </InputOTP>
            </div>
          </div>

          <Button
            type="submit"
            disabled={
              isPending ||
              !currentPassword ||
              oldPin.length < 4 ||
              newPin.length < 4 ||
              confirmPin.length < 4
            }
            className="rounded-xl"
          >
            {isPending ? (
              <>
                <Loader2
                  className="mr-2 h-4 w-4 animate-spin"
                  aria-hidden="true"
                />
                Updating PIN...
              </>
            ) : (
              "Update PIN"
            )}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
