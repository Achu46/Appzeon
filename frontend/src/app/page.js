"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowRight,
  BarChart3,
  CheckCircle2,
  FolderKanban,
  History,
  LayoutDashboard,
  ListChecks,
  Menu,
  ShieldCheck,
  Sparkles,
  Users,
  X,
} from "lucide-react";
import AppLogo from "@/components/AppLogo";
import HeroAnimatedShowcase from "@/components/HeroAnimatedShowcase";
import ThemeToggle from "@/components/ThemeToggle";
import { getDashboardRoute, getStoredUser, getToken } from "@/lib/auth";

const FEATURES = [
  {
    icon: ShieldCheck,
    title: "Enforced RBAC Security",
    desc: "FastAPI dependencies and object-level ownership checks keep projects and tasks strictly isolated.",
  },
  {
    icon: FolderKanban,
    title: "Project & Team Lifecycle",
    desc: "Assign Project Managers, group developers, track timelines, and monitor completion progress.",
  },
  {
    icon: ListChecks,
    title: "Table & Grid Workflows",
    desc: "Switch seamlessly between searchable, sortable tables and responsive task card grids.",
  },
  {
    icon: History,
    title: "Centralized Activity Logs",
    desc: "Every status change and task reassignment is recorded automatically with user & timestamp.",
  },
  {
    icon: BarChart3,
    title: "Real-Time Analytics",
    desc: "Database-aggregated KPIs, status donuts, priority bars, and completion trends per role.",
  },
  {
    icon: Users,
    title: "Seamless Collaboration",
    desc: "Threaded comments on tasks keep PMs and developers aligned from start to review approval.",
  },
];

const ROLES = [
  {
    role: "Admin",
    badge: "bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-500/20",
    perks: [
      "Manage all users, roles & active status",
      "Create, edit, and delete projects",
      "Assign Project Managers & developers",
      "Global analytics across every team",
    ],
  },
  {
    role: "Project Manager",
    badge: "bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border-indigo-500/20",
    perks: [
      "View and coordinate assigned projects",
      "Create tasks, set priorities & deadlines",
      "Assign or reassign developers cleanly",
      "Review & approve In Review tasks",
    ],
  },
  {
    role: "Developer",
    badge: "bg-teal-500/10 text-teal-600 dark:text-teal-400 border-teal-500/20",
    perks: [
      "Focused personal task queue & dashboard",
      "Start tasks & submit work for PM review",
      "Collaborate via threaded task comments",
      "Strict protection from unauthorized task IDs",
    ],
  },
];

const STEPS = [
  {
    step: "01",
    title: "Set up teams & roles",
    desc: "Admins onboard Project Managers and Developers with secure bcrypt & JWT authentication.",
  },
  {
    step: "02",
    title: "Launch projects & tasks",
    desc: "Admins assign PMs to projects; PMs break work into prioritized tasks with clear deadlines.",
  },
  {
    step: "03",
    title: "Execute & submit reviews",
    desc: "Developers start tasks, collaborate in comments, and move completed work to In Review.",
  },
  {
    step: "04",
    title: "Approve & track metrics",
    desc: "PMs approve tasks to Completed while live Recharts dashboards update completion rates.",
  },
];

export default function LandingPage() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [dashHref, setDashHref] = useState(null);

  useEffect(() => {
    const token = getToken();
    const user = getStoredUser();
    if (token && user?.role) {
      setDashHref(getDashboardRoute(user.role));
    }
  }, []);

  return (
    <div className="min-h-screen bg-background text-foreground overflow-x-hidden">
      {/* Sticky Glass Navbar */}
      <header className="sticky top-0 z-40 glass-card border-b border-border">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6">
          <Link href="/" className="flex items-center">
            <AppLogo />
          </Link>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-muted">
            <a href="#features" className="hover:text-foreground transition-colors">
              Features
            </a>
            <a href="#roles" className="hover:text-foreground transition-colors">
              Roles
            </a>
            <a href="#how-it-works" className="hover:text-foreground transition-colors">
              How it works
            </a>
          </nav>

          <div className="hidden md:flex items-center gap-2.5">
            <ThemeToggle />
            {dashHref ? (
              <Link
                href={dashHref}
                className="inline-flex h-10 items-center gap-2 rounded-xl primary-gradient px-4 text-sm font-semibold text-white shadow-sm hover:opacity-95 transition-opacity"
              >
                <LayoutDashboard className="h-4 w-4" />
                Go to Dashboard
              </Link>
            ) : (
              <>
                <Link
                  href="/login"
                  className="inline-flex h-10 items-center rounded-xl border border-border bg-surface px-4 text-sm font-semibold text-foreground hover:bg-surface-2 transition-colors"
                >
                  Login
                </Link>
                <Link
                  href="/register"
                  className="inline-flex h-10 items-center gap-1.5 rounded-xl primary-gradient px-4 text-sm font-semibold text-white shadow-sm hover:opacity-95 transition-opacity"
                >
                  Get Started
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </>
            )}
          </div>

          <div className="flex md:hidden items-center gap-2">
            <ThemeToggle />
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label="Toggle navigation menu"
              className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-border bg-surface text-foreground"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Menu */}
        {mobileMenuOpen ? (
          <div className="md:hidden border-t border-border bg-surface px-4 py-4 space-y-3">
            <a
              href="#features"
              onClick={() => setMobileMenuOpen(false)}
              className="block py-2 text-sm font-medium text-foreground"
            >
              Features
            </a>
            <a
              href="#roles"
              onClick={() => setMobileMenuOpen(false)}
              className="block py-2 text-sm font-medium text-foreground"
            >
              Roles
            </a>
            <a
              href="#how-it-works"
              onClick={() => setMobileMenuOpen(false)}
              className="block py-2 text-sm font-medium text-foreground"
            >
              How it works
            </a>
            <div className="flex flex-col gap-2 pt-2 border-t border-border">
              {dashHref ? (
                <Link
                  href={dashHref}
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex h-11 items-center justify-center gap-2 rounded-xl primary-gradient text-sm font-semibold text-white"
                >
                  <LayoutDashboard className="h-4 w-4" />
                  Go to Dashboard
                </Link>
              ) : (
                <>
                  <Link
                    href="/login"
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex h-11 items-center justify-center rounded-xl border border-border bg-surface-2 text-sm font-semibold"
                  >
                    Login
                  </Link>
                  <Link
                    href="/register"
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex h-11 items-center justify-center rounded-xl primary-gradient text-sm font-semibold text-white"
                  >
                    Get Started
                  </Link>
                </>
              )}
            </div>
          </div>
        ) : null}
      </header>

      {/* Hero Section */}
      <section className="mx-auto max-w-7xl px-4 pt-12 pb-16 sm:px-6 lg:pt-20 lg:pb-24">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
            className="lg:col-span-6 space-y-6"
          >
            <div className="inline-flex items-center gap-2 rounded-full border border-indigo-500/25 bg-indigo-500/10 px-3.5 py-1.5 text-xs font-semibold text-indigo-600 dark:text-indigo-400">
              <Sparkles className="h-3.5 w-3.5" />
              Role-Based Project & Team Platform
            </div>

            <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight leading-[1.12] text-foreground">
              Orchestrate projects, teams, and reviews with{" "}
              <span className="bg-gradient-to-r from-indigo-600 to-violet-600 dark:from-indigo-400 dark:to-violet-400 bg-clip-text text-transparent">
                zero chaos.
              </span>
            </h1>

            <p className="text-base sm:text-lg text-muted max-w-xl leading-relaxed">
              Appzeon unites Admins, Project Managers, and Developers with strict RBAC
              security, live task tracking, activity audit logs, and real-time Recharts
              analytics.
            </p>

            <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3 pt-1">
              <Link
                href={dashHref || "/register"}
                className="inline-flex h-12 items-center justify-center gap-2 rounded-xl primary-gradient px-6 text-sm font-semibold text-white shadow-md hover:opacity-95 transition-opacity"
              >
                {dashHref ? "Open Workspace" : "Get Started Free"}
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/login"
                className="inline-flex h-12 items-center justify-center gap-2 rounded-xl border border-border bg-surface px-6 text-sm font-semibold text-foreground hover:bg-surface-2 transition-colors"
              >
                Sign In to Demo
              </Link>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, scale: 0.97 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="lg:col-span-6"
          >
            <HeroAnimatedShowcase />
          </motion.div>
        </div>

        {/* Animated Stats Strip */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.4 }}
          className="mt-12 sm:mt-14 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4"
        >
          {[
            { value: "3 Roles", label: "Admin, PM & Developer RBAC" },
            { value: "4 States", label: "Pending → In Progress → Review → Done" },
            { value: "100%", label: "Audit Logged Transitions" },
            { value: "Real-Time", label: "DB-Aggregated Dashboards" },
          ].map((stat) => (
            <div
              key={stat.label}
              className="rounded-2xl border border-border bg-surface p-5 text-center shadow-sm"
            >
              <p className="text-xl sm:text-2xl font-extrabold text-primary">{stat.value}</p>
              <p className="mt-1 text-xs text-muted">{stat.label}</p>
            </div>
          ))}
        </motion.div>
      </section>

      {/* Features Grid */}
      <section id="features" className="border-t border-border bg-surface/50 py-16 lg:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">
              Everything your engineering org needs
            </h2>
            <p className="mt-2 text-sm sm:text-base text-muted">
              Built for correctness, security, and instant visibility across every team.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {FEATURES.map((feat, idx) => {
              const Icon = feat.icon;
              return (
                <motion.div
                  key={feat.title}
                  initial={{ opacity: 0, y: 16 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.35, delay: idx * 0.05 }}
                  className="rounded-2xl border border-border bg-surface p-6 shadow-sm hover:shadow-md transition-shadow"
                >
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl primary-gradient text-white mb-4">
                    <Icon className="h-5 w-5 stroke-[1.8]" />
                  </div>
                  <h3 className="text-base font-bold text-foreground">{feat.title}</h3>
                  <p className="mt-2 text-sm text-muted leading-relaxed">{feat.desc}</p>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Role Cards */}
      <section id="roles" className="py-16 lg:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">
              Tailored workspaces for every role
            </h2>
            <p className="mt-2 text-sm sm:text-base text-muted">
              Server-enforced permissions ensure every member sees exactly what they need.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {ROLES.map((item, idx) => (
              <motion.div
                key={item.role}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.35, delay: idx * 0.07 }}
                className="rounded-2xl border border-border bg-surface p-6 shadow-sm flex flex-col justify-between"
              >
                <div>
                  <span
                    className={`inline-flex rounded-full border px-3 py-1 text-xs font-semibold ${item.badge}`}
                  >
                    {item.role}
                  </span>
                  <ul className="mt-5 space-y-3">
                    {item.perks.map((perk) => (
                      <li key={perk} className="flex items-start gap-2.5 text-sm text-foreground">
                        <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0 mt-0.5" />
                        <span>{perk}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <Link
                  href="/login"
                  className="mt-6 inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline"
                >
                  Explore {item.role} view <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="border-t border-border bg-surface/50 py-16 lg:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">How it works</h2>
            <p className="mt-2 text-sm sm:text-base text-muted">
              From project kickoff to review approval in four structured steps.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {STEPS.map((s) => (
              <div
                key={s.step}
                className="rounded-2xl border border-border bg-surface p-6 shadow-sm"
              >
                <span className="text-xs font-extrabold tracking-widest text-primary">
                  STEP {s.step}
                </span>
                <h3 className="mt-2 text-base font-bold text-foreground">{s.title}</h3>
                <p className="mt-2 text-sm text-muted leading-relaxed">{s.desc}</p>
              </div>
            ))}
          </div>

          {/* Dashboard Preview Mockup */}
          <div className="mt-12 sm:mt-14 rounded-3xl border border-border bg-surface p-5 sm:p-8 shadow-lg">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4 mb-6">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-primary">
                  Live Workspace Preview
                </p>
                <h3 className="text-lg font-bold text-foreground">
                  Executive & Team Analytics
                </h3>
              </div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                Synced Live
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
              {[
                { label: "Active Projects", val: "14" },
                { label: "Tasks Completed", val: "128" },
                { label: "In Review", val: "9" },
                { label: "Completion Rate", val: "89.5%" },
              ].map((m) => (
                <div key={m.label} className="rounded-xl bg-surface-2/80 p-4 border border-border/60">
                  <p className="text-xs text-muted">{m.label}</p>
                  <p className="mt-1 text-2xl font-bold text-foreground">{m.val}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* CTA Banner */}
      <section className="py-12 sm:py-16">
        <div className="mx-auto max-w-5xl px-4 sm:px-6">
          <div className="rounded-3xl primary-gradient p-6 sm:p-12 text-center text-white shadow-xl">
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Ready to streamline your team&apos;s delivery?
            </h2>
            <p className="mt-2 text-sm sm:text-base text-indigo-100 max-w-xl mx-auto">
              Create a Developer account in seconds or sign in with the seeded Admin, PM,
              and Developer workspace accounts.
            </p>
            <div className="mt-6 flex flex-col sm:flex-row flex-wrap justify-center gap-3">
              <Link
                href="/register"
                className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-white px-6 text-sm font-semibold text-indigo-700 hover:bg-indigo-50 transition-colors"
              >
                Create Account
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/login"
                className="inline-flex h-11 items-center justify-center rounded-xl border border-white/30 bg-white/10 px-6 text-sm font-semibold text-white hover:bg-white/20 transition-colors"
              >
                Sign In
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border bg-surface py-8">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 flex flex-col sm:flex-row flex-wrap items-center justify-between gap-4 text-xs text-muted text-center sm:text-left">
          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 sm:gap-3">
            <AppLogo />
            <span>· Project & Team Management Platform</span>
          </div>
          <div className="flex items-center gap-5">
            <Link href="/login" className="hover:text-foreground">
              Login
            </Link>
            <Link href="/register" className="hover:text-foreground">
              Register
            </Link>
            <a href="#features" className="hover:text-foreground">
              Features
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
