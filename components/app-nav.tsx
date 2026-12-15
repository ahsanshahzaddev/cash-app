"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Eye,
  LayoutGrid,
  ReceiptText,
  ShieldCheck,
  SlidersHorizontal,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { UserRole } from "@/lib/validations";
import { BrandLogo } from "@/components/brand-logo";
import { LogoutButton } from "@/components/logout-button";
import { ThemeToggle } from "@/components/theme-toggle";

interface AppNavProps {
  userName: string;
  userRole: UserRole;
}

const NAV_ITEMS = [
  {
    href: "/dashboard",
    label: "Dashboard",
    icon: LayoutGrid,
  },
  {
    href: "/logs",
    label: "Logs",
    icon: ReceiptText,
  },
  {
    href: "/settings",
    label: "Settings",
    icon: SlidersHorizontal,
  },
] as const;

export function AppNav({ userName, userRole }: AppNavProps) {
  const pathname = usePathname();
  const isAdmin = userRole === "admin";

  return (
    <>
      {/* Floating Glassmorphic Top Navbar */}
      <div className="sticky top-0 z-40 px-3 pt-3 sm:px-4">
        <header className="glass-nav mx-auto flex h-14 max-w-4xl items-center justify-between gap-3 rounded-2xl px-3 sm:h-16 sm:px-4">
          {/* Brand + User */}
          <Link
            href="/dashboard"
            className="group flex min-w-0 items-center gap-2.5 transition-opacity active:opacity-80"
          >
            <BrandLogo
              size="sm"
              className="transition-transform duration-200 group-hover:scale-105"
            />
            <div className="min-w-0">
              <p className="truncate text-sm font-bold leading-none tracking-tight">
                Money Tracker
              </p>
              <p className="mt-1 flex items-center gap-1.5 truncate text-[11px] text-muted-foreground">
                <span className="truncate font-medium">{userName}</span>
                <span
                  className={cn(
                    "inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.25 text-[10px] font-semibold capitalize",
                    isAdmin
                      ? "bg-emerald-500/12 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300"
                      : "bg-sky-500/12 text-sky-700 dark:bg-sky-500/20 dark:text-sky-300"
                  )}
                >
                  {isAdmin ? (
                    <ShieldCheck className="h-2.5 w-2.5" aria-hidden="true" />
                  ) : (
                    <Eye className="h-2.5 w-2.5" aria-hidden="true" />
                  )}
                  {userRole}
                </span>
              </p>
            </div>
          </Link>

          {/* Desktop Glass Pill Navigation */}
          <nav
            aria-label="Primary"
            className="hidden items-center gap-1 rounded-full bg-black/[0.045] p-1 dark:bg-white/[0.06] md:flex"
          >
            {NAV_ITEMS.map((item) => {
              const isActive =
                pathname === item.href ||
                pathname.startsWith(`${item.href}/`);
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-semibold transition-all duration-200 active:scale-95",
                    isActive
                      ? "bg-white text-foreground shadow-xs dark:bg-white/15 dark:text-white"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  <Icon
                    className={cn(
                      "h-4 w-4 transition-colors",
                      isActive && "text-emerald-600 dark:text-emerald-400"
                    )}
                    aria-hidden="true"
                  />
                  {item.label}
                </Link>
              );
            })}
          </nav>

          {/* Actions */}
          <div className="flex shrink-0 items-center gap-1">
            <ThemeToggle />
            <LogoutButton />
          </div>
        </header>
      </div>

      {/* Floating Glassmorphic Mobile Bottom Dock */}
      <nav
        aria-label="Mobile navigation"
        className="pointer-events-none fixed inset-x-0 bottom-0 z-40 px-4 pb-[calc(0.75rem+env(safe-area-inset-bottom))] md:hidden"
      >
        <div className="glass-nav pointer-events-auto mx-auto grid h-16 max-w-sm grid-cols-3 items-center rounded-2xl p-1.5">
          {NAV_ITEMS.map((item) => {
            const isActive =
              pathname === item.href || pathname.startsWith(`${item.href}/`);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex h-full flex-col items-center justify-center gap-0.5 rounded-xl text-[11px] font-semibold transition-all duration-200 active:scale-95",
                  isActive
                    ? "bg-emerald-500/12 text-emerald-700 dark:bg-emerald-400/15 dark:text-emerald-300"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                <Icon
                  className={cn(
                    "h-5 w-5 transition-transform duration-200",
                    isActive && "scale-105"
                  )}
                  aria-hidden="true"
                />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </>
  );
}
