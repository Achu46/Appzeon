"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Compass, Home, LayoutDashboard } from "lucide-react";
import AppLogo from "@/components/AppLogo";
import ThemeToggle from "@/components/ThemeToggle";
import { getDashboardRoute, getStoredUser, getToken } from "@/lib/auth";
import { Button } from "@/components/ui";

export default function NotFoundPage() {
  const [dashHref, setDashHref] = useState(null);

  useEffect(() => {
    const token = getToken();
    const user = getStoredUser();
    if (token && user?.role) {
      setDashHref(getDashboardRoute(user.role));
    }
  }, []);

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <header className="glass-card border-b border-border px-4 py-3 sm:px-6">
        <div className="mx-auto flex max-w-7xl items-center justify-between">
          <Link href="/" className="flex items-center">
            <AppLogo />
          </Link>
          <ThemeToggle />
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center px-4 py-12 sm:py-16">
        <div className="relative w-full max-w-lg rounded-3xl border border-border bg-surface p-6 sm:p-10 text-center shadow-xl overflow-hidden">
          <div
            className="pointer-events-none absolute -top-20 -right-20 h-48 w-48 rounded-full bg-indigo-500/15 blur-3xl"
            aria-hidden="true"
          />
          <div
            className="pointer-events-none absolute -bottom-20 -left-20 h-48 w-48 rounded-full bg-violet-500/15 blur-3xl"
            aria-hidden="true"
          />

          <div className="relative z-10 flex flex-col items-center">
            <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-2xl primary-gradient text-white shadow-md">
              <Compass className="h-8 w-8 stroke-[1.8]" />
            </div>

            <span className="inline-flex items-center rounded-full border border-indigo-500/25 bg-indigo-500/10 px-3 py-1 text-xs font-bold tracking-wider text-indigo-600 dark:text-indigo-400">
              ERROR 404
            </span>

            <h1 className="mt-4 text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground">
              Page not found
            </h1>

            <p className="mt-2 text-sm sm:text-base text-muted max-w-md leading-relaxed">
              The page you&apos;re looking for doesn&apos;t exist, was moved, or you don&apos;t
              have access to this route.
            </p>

            <div className="mt-7 flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center justify-center gap-3 w-full">
              {dashHref ? (
                <Link href={dashHref} className="w-full sm:w-auto">
                  <Button size="lg" className="w-full sm:w-auto">
                    <LayoutDashboard className="h-4 w-4" />
                    Go to Dashboard
                  </Button>
                </Link>
              ) : (
                <Link href="/" className="w-full sm:w-auto">
                  <Button size="lg" className="w-full sm:w-auto">
                    <Home className="h-4 w-4" />
                    Back to Home
                  </Button>
                </Link>
              )}

              <button
                type="button"
                onClick={() => window.history.back()}
                className="inline-flex h-11 w-full sm:w-auto items-center justify-center gap-2 rounded-xl border border-border bg-surface-2 px-5 text-sm font-semibold text-foreground hover:opacity-90 transition-opacity focus-ring"
              >
                <ArrowLeft className="h-4 w-4 stroke-[1.8]" />
                Go Back
              </button>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
