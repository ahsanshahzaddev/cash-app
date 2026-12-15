import type { Metadata } from "next";
import { LoginForm } from "@/components/login-form";
import { ThemeToggle } from "@/components/theme-toggle";

export const metadata: Metadata = {
  title: "Sign in | Money Tracker",
  description: "Sign in to your private money tracker.",
};

export default function LoginPage() {
  return (
    <main className="app-canvas relative flex min-h-dvh flex-col items-center justify-center px-4 py-8">
      <div className="absolute top-4 right-4">
        <div className="glass-nav rounded-full p-0.5">
          <ThemeToggle />
        </div>
      </div>

      <LoginForm />
    </main>
  );
}
