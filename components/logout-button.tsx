"use client";

import { useTransition } from "react";
import { Loader2, LogOut } from "lucide-react";
import { logoutAction } from "@/lib/actions/auth";
import { Button } from "@/components/ui/button";

export function LogoutButton() {
  const [isPending, startTransition] = useTransition();

  return (
    <Button
      type="button"
      variant="ghost"
      size="sm"
      disabled={isPending}
      aria-label="Sign out"
      onClick={() => startTransition(() => logoutAction())}
      className="h-9 rounded-full px-2.5 text-muted-foreground transition-all hover:bg-destructive/10 hover:text-destructive active:scale-95 sm:px-3.5"
    >
      {isPending ? (
        <Loader2 className="h-4 w-4 animate-spin sm:mr-1.5" aria-hidden="true" />
      ) : (
        <LogOut className="h-4 w-4 sm:mr-1.5" aria-hidden="true" />
      )}
      <span className="hidden text-xs font-medium sm:inline">
        {isPending ? "Signing out..." : "Sign out"}
      </span>
    </Button>
  );
}
