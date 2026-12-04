"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import {
  ChevronLeft,
  ChevronRight,
  FolderKanban,
  LayoutDashboard,
  ListChecks,
  LogOut,
  User,
  Users,
  X,
} from "lucide-react";
import { getDashboardRoute } from "@/lib/auth";
import { prefetchForHref } from "@/lib/prefetch";
import AppLogo from "./AppLogo";
import { Avatar, Badge, Tooltip } from "./ui";

export default function Sidebar({
  user,
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
  onLogout,
}) {
  const pathname = usePathname();
  const queryClient = useQueryClient();

  const role = user?.role;
  const navItems = [
    {
      label: "Dashboard",
      href: getDashboardRoute(role),
      icon: LayoutDashboard,
      roles: ["Admin", "Project Manager", "Developer"],
    },
    {
      label: "Users",
      href: "/admin/users",
      icon: Users,
      roles: ["Admin"],
    },
    {
      label: "Projects",
      href: "/projects",
      icon: FolderKanban,
      roles: ["Admin", "Project Manager"],
    },
    {
      label: role === "Developer" ? "My Tasks" : "Tasks",
      href: "/tasks",
      icon: ListChecks,
      roles: ["Admin", "Project Manager", "Developer"],
    },
    {
      label: "Profile",
      href: "/profile",
      icon: User,
      roles: ["Admin", "Project Manager", "Developer"],
    },
  ].filter((item) => item.roles.includes(role));

  const renderLinks = (isCollapsed) =>
    navItems.map((item) => {
      const Icon = item.icon;
      const isActive =
        pathname === item.href ||
        (item.href !== "/" && pathname.startsWith(item.href + "/"));

      const linkEl = (
        <Link
          key={item.href}
          href={item.href}
          prefetch
          onMouseEnter={() => prefetchForHref(queryClient, item.href, role)}
          onFocus={() => prefetchForHref(queryClient, item.href, role)}
          onClick={onCloseMobile}
          className={`group flex h-11 items-center gap-3 rounded-xl px-3 text-sm font-medium transition-all duration-200 focus-ring ${
            isActive
              ? "primary-gradient text-white shadow-sm"
              : "text-muted hover:bg-surface-2 hover:text-foreground"
          } ${isCollapsed ? "justify-center px-0 w-11 mx-auto" : ""}`}
        >
          <Icon className="h-[18px] w-[18px] shrink-0 stroke-[1.8]" />
          {!isCollapsed ? <span className="truncate">{item.label}</span> : null}
        </Link>
      );

      return isCollapsed ? (
        <div key={item.href} className="flex justify-center">
          <Tooltip content={item.label}>{linkEl}</Tooltip>
        </div>
      ) : (
        linkEl
      );
    });

  return (
    <>
      {/* Mobile overlay */}
      {mobileOpen ? (
        <div
          className="fixed inset-0 z-40 bg-slate-950/55 backdrop-blur-xs lg:hidden"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      ) : null}

      {/* Mobile Drawer */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-72 border-r border-border bg-surface text-foreground flex flex-col transition-transform duration-200 lg:hidden ${
          mobileOpen ? "translate-x-0" : "-translate-x-full"
        }`}
        aria-label="Mobile navigation"
      >
        <div className="flex items-center justify-between border-b border-border px-4 py-4">
          <Link href="/" onClick={onCloseMobile} className="flex items-center">
            <AppLogo />
          </Link>
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close navigation menu"
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl text-muted hover:bg-surface-2 hover:text-foreground focus-ring"
          >
            <X className="h-5 w-5 stroke-[1.8]" />
          </button>
        </div>

        <nav className="flex-1 space-y-1.5 px-3 py-4 overflow-y-auto">{renderLinks(false)}</nav>

        <div className="border-t border-border p-4 space-y-3">
          <div className="flex items-center gap-3">
            <Avatar name={user?.name} src={user?.avatar_url} size="md" />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-foreground truncate">{user?.name}</p>
              <p className="text-xs text-muted truncate">{user?.email}</p>
            </div>
          </div>
          <Badge label={user?.role} />
          <button
            type="button"
            onClick={onLogout}
            className="flex h-10 w-full items-center justify-center gap-2 rounded-xl border border-border bg-surface-2 px-3 text-xs font-semibold text-foreground hover:opacity-90 transition-opacity focus-ring"
          >
            <LogOut className="h-4 w-4 stroke-[1.8]" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Desktop Collapsible Sidebar */}
      <aside
        className={`hidden lg:flex lg:flex-col lg:shrink-0 lg:h-full overflow-hidden border-r border-border bg-surface text-foreground transition-[width] duration-200 ${
          collapsed ? "w-20" : "w-64"
        }`}
        aria-label="Desktop navigation"
      >
        <div
          className={`flex items-center border-b border-border px-4 py-4 ${
            collapsed ? "justify-center" : "justify-between"
          }`}
        >
          <Link href="/" className="flex items-center min-w-0">
            <AppLogo compact={collapsed} />
          </Link>
          {!collapsed ? (
            <button
              type="button"
              onClick={onToggleCollapse}
              aria-label="Collapse sidebar"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-muted hover:bg-surface-2 hover:text-foreground focus-ring"
            >
              <ChevronLeft className="h-4 w-4 stroke-[1.8]" />
            </button>
          ) : null}
        </div>

        {collapsed ? (
          <div className="flex justify-center pt-3">
            <Tooltip content="Expand sidebar">
              <button
                type="button"
                onClick={onToggleCollapse}
                aria-label="Expand sidebar"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-muted hover:bg-surface-2 hover:text-foreground focus-ring"
              >
                <ChevronRight className="h-4 w-4 stroke-[1.8]" />
              </button>
            </Tooltip>
          </div>
        ) : null}

        <nav className="flex-1 space-y-1.5 px-3 py-4 overflow-y-auto">
          {renderLinks(collapsed)}
        </nav>

        <div className="border-t border-border p-3">
          <div
            className={`flex items-center gap-2.5 rounded-xl bg-surface-2/70 p-2.5 ${
              collapsed ? "justify-center" : ""
            }`}
          >
            <Avatar name={user?.name} src={user?.avatar_url} size="sm" />
            {!collapsed ? (
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold text-foreground truncate">{user?.name}</p>
                <p className="text-[11px] text-muted truncate">{user?.role}</p>
              </div>
            ) : null}
          </div>
        </div>
      </aside>
    </>
  );
}
