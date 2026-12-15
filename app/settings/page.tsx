import { Suspense } from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { AppNav } from "@/components/app-nav";
import { ChangePasswordForm, ChangePinForm } from "@/components/settings-forms";
import { SettingsSkeleton } from "@/components/skeletons";

export const metadata: Metadata = {
  title: "Settings | Money Tracker",
};

async function SettingsContent() {
  const session = await auth();
  if (!session?.user) {
    redirect("/login");
  }

  const isAdmin = session.user.role === "admin";

  return (
    <div className="flex min-h-dvh flex-col bg-muted/25">
      <AppNav userName={session.user.name} userRole={session.user.role} />

      <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-6 px-4 pt-6 pb-24 md:py-8">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Security Settings</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Manage your password{isAdmin ? " and transaction PIN" : ""}.
          </p>
        </div>

        <div className="space-y-6">
          <ChangePasswordForm />
          {isAdmin && <ChangePinForm />}
        </div>
      </main>
    </div>
  );
}

export default function SettingsPage() {
  return (
    <Suspense fallback={<SettingsSkeleton />}>
      <SettingsContent />
    </Suspense>
  );
}
