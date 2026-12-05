"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useIsFetching, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import {
  Bell,
  ChevronDown,
  LogOut,
  Menu,
  RefreshCw,
  Search,
  Settings,
  User,
} from "lucide-react";
import api from "@/lib/api";
import { setStoredUser } from "@/lib/auth";
import ThemeToggle from "./ThemeToggle";
import { Avatar, Badge, Dropdown, Tooltip } from "./ui";

export default function Navbar({ user, title, breadcrumb, onOpenMobile, onLogout }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const isFetchingCount = useIsFetching();
  const [globalSearch, setGlobalSearch] = useState("");
  const [manualRefreshing, setManualRefreshing] = useState(false);

  const handleGlobalSearch = (e) => {
    e.preventDefault();
    const q = globalSearch.trim();
    if (!q) return;
    router.push(`/tasks?search=${encodeURIComponent(q)}`);
  };

  const handleLiveRefresh = async () => {
    setManualRefreshing(true);
    try {
      await Promise.all([
        queryClient.invalidateQueries(),
        queryClient.refetchQueries({ type: "active" }),
        api
          .get("/api/auth/me")
          .then((res) => setStoredUser(res.data))
          .catch(() => {}),
      ]);
      toast.success("Live data refreshed");
    } catch {
      toast.error("Unable to refresh live data");
    } finally {
      setManualRefreshing(false);
    }
  };

  const isSpinning = manualRefreshing || isFetchingCount > 0;

  return (
    <header className="sticky top-0 z-30 glass-card border-b border-border px-3 py-2.5 sm:px-6 sm:py-3">
      <div className="flex items-center justify-between gap-2 sm:gap-3">
        {/* Left: Hamburger + Title / Breadcrumb */}
        <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1">
          <button
            type="button"
            onClick={onOpenMobile}
            aria-label="Open navigation menu"
            className="lg:hidden inline-flex h-11 w-11 min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-xl border border-border bg-surface text-foreground hover:bg-surface-2 focus-ring"
          >
            <Menu className="h-5 w-5 stroke-[1.8]" />
          </button>

          <div className="min-w-0">
            {breadcrumb ? (
              <p className="text-[11px] font-medium text-muted truncate">{breadcrumb}</p>
            ) : null}
            <h1 className="text-sm sm:text-lg font-bold text-foreground truncate">
              {title}
            </h1>
          </div>
        </div>

        {/* Center/Right: Global Search, Internal Refresh, ThemeToggle, Notifications, User Dropdown */}
        <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
          <form onSubmit={handleGlobalSearch} className="hidden md:flex items-center relative">
            <Search className="pointer-events-none absolute left-3 h-4 w-4 text-muted stroke-[1.8]" />
            <input
              type="search"
              value={globalSearch}
              onChange={(e) => setGlobalSearch(e.target.value)}
              placeholder="Quick search tasks..."
              aria-label="Global task search"
              className="h-10 w-56 lg:w-64 rounded-xl border border-border bg-surface pl-9 pr-3 text-sm text-foreground placeholder:text-muted focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 transition-all"
            />
          </form>

          <Tooltip content="Refresh live data">
            <button
              type="button"
              onClick={handleLiveRefresh}
              disabled={manualRefreshing}
              aria-label="Refresh live data"
              className="inline-flex h-10 w-10 min-h-[40px] min-w-[40px] items-center justify-center rounded-xl border border-border bg-surface text-foreground hover:bg-surface-2 transition-colors duration-200 focus-ring disabled:opacity-60"
            >
              <RefreshCw
                className={`h-4 w-4 stroke-[1.8] ${
                  isSpinning ? "animate-spin text-primary" : "text-foreground"
                }`}
              />
            </button>
          </Tooltip>

          <ThemeToggle />

          <Dropdown
            trigger={
              <button
                type="button"
                aria-label="Notifications"
                className="relative inline-flex h-10 w-10 items-center justify-center rounded-xl border border-border bg-surface text-muted hover:text-foreground hover:bg-surface-2 transition-colors focus-ring"
              >
                <Bell className="h-4 w-4 stroke-[1.8]" />
                <span className="absolute top-2 right-2 h-2 w-2 rounded-full bg-indigo-500" />
              </button>
            }
          >
            <div className="p-2.5 space-y-2 w-[min(16rem,calc(100vw-3rem))]">
              <p className="text-xs font-semibold text-foreground">Workspace Shortcuts</p>
              <Link
                href="/tasks"
                className="block rounded-lg px-2.5 py-2 text-xs text-muted hover:bg-surface-2 hover:text-foreground transition-colors"
              >
                View active & overdue tasks →
              </Link>
              {user?.role !== "Developer" ? (
                <Link
                  href="/projects"
                  className="block rounded-lg px-2.5 py-2 text-xs text-muted hover:bg-surface-2 hover:text-foreground transition-colors"
                >
                  Review project timelines →
                </Link>
              ) : null}
            </div>
          </Dropdown>

          <Dropdown
            trigger={
              <button
                type="button"
                aria-label="Account menu"
                className="inline-flex h-10 items-center gap-2 rounded-xl border border-border bg-surface px-2 sm:px-2.5 hover:bg-surface-2 transition-colors focus-ring"
              >
                <Avatar name={user?.name} src={user?.avatar_url} size="sm" />
                <span className="hidden sm:inline text-xs font-semibold text-foreground max-w-[110px] truncate">
                  {user?.name}
                </span>
                <ChevronDown className="hidden sm:inline h-3.5 w-3.5 text-muted stroke-[1.8]" />
              </button>
            }
          >
            <div className="px-3 py-2 border-b border-border mb-1">
              <p className="text-xs font-semibold text-foreground truncate">{user?.name}</p>
              <p className="text-[11px] text-muted truncate mb-1.5">{user?.email}</p>
              <Badge label={user?.role} />
            </div>
            <Link
              href="/profile"
              className="flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-foreground hover:bg-surface-2 transition-colors"
            >
              <User className="h-3.5 w-3.5 stroke-[1.8]" />
              My Profile
            </Link>
            <Link
              href="/profile"
              className="flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-foreground hover:bg-surface-2 transition-colors"
            >
              <Settings className="h-3.5 w-3.5 stroke-[1.8]" />
              Account Settings
            </Link>
            <button
              type="button"
              onClick={onLogout}
              className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-red-600 dark:text-red-400 hover:bg-red-500/10 transition-colors"
            >
              <LogOut className="h-3.5 w-3.5 stroke-[1.8]" />
              Sign Out
            </button>
          </Dropdown>
        </div>
      </div>
    </header>
  );
}
