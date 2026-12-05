"use client";

import { motion } from "framer-motion";
import {
  Activity,
  CheckCircle2,
  Clock,
  FolderKanban,
  ShieldCheck,
  TrendingUp,
} from "lucide-react";

const CHART_BARS = [38, 56, 48, 72, 64, 88, 96];

export default function HeroAnimatedShowcase() {
  return (
    <div className="relative w-full min-h-[340px] sm:min-h-[440px] flex items-center justify-center px-0 py-2 sm:p-6">
      {/* Ambient glowing backdrop */}
      <motion.div
        aria-hidden="true"
        animate={{ scale: [1, 1.08, 1], opacity: [0.45, 0.7, 0.45] }}
        transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
        className="pointer-events-none absolute -top-6 right-6 h-56 w-56 rounded-full bg-indigo-500/25 blur-3xl"
      />
      <motion.div
        aria-hidden="true"
        animate={{ scale: [1.05, 0.95, 1.05], opacity: [0.35, 0.6, 0.35] }}
        transition={{ duration: 7, repeat: Infinity, ease: "easeInOut" }}
        className="pointer-events-none absolute -bottom-6 left-6 h-56 w-56 rounded-full bg-violet-500/25 blur-3xl"
      />

      {/* Subtle dotted grid surface */}
      <div className="relative w-full max-w-lg">
        {/* Main Center Workspace Card */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="relative z-10 rounded-3xl border border-border bg-surface/95 backdrop-blur-xl p-4 sm:p-6 shadow-2xl"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl primary-gradient text-white shadow-sm">
                <FolderKanban className="h-5 w-5 stroke-[1.8]" />
              </div>
              <div>
                <p className="text-sm font-bold text-foreground">Q4 Platform Delivery</p>
                <p className="text-xs text-muted">14 Tasks · 3 Team Members</p>
              </div>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-2.5 py-1 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
              Live Sync
            </span>
          </div>

          {/* Animated Sprint Progress */}
          <div className="mt-5">
            <div className="flex items-center justify-between text-xs mb-2">
              <span className="font-medium text-muted">Sprint Completion</span>
              <span className="font-bold text-foreground">88%</span>
            </div>
            <div className="h-2.5 w-full rounded-full bg-surface-2 overflow-hidden">
              <motion.div
                initial={{ width: "0%" }}
                animate={{ width: "88%" }}
                transition={{ duration: 1.1, delay: 0.25, ease: "easeOut" }}
                className="h-full rounded-full primary-gradient"
              />
            </div>
          </div>

          {/* Animated Bar Analytics */}
          <div className="mt-6 rounded-2xl border border-border/70 bg-surface-2/50 p-4">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                <Activity className="h-3.5 w-3.5 text-primary" />
                Weekly Velocity
              </span>
              <span className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                <TrendingUp className="h-3.5 w-3.5" />
                +24%
              </span>
            </div>
            <div className="flex items-end justify-between gap-2 h-24 pt-2">
              {CHART_BARS.map((val, idx) => (
                <div key={idx} className="flex-1 flex flex-col items-center justify-end h-full">
                  <motion.div
                    initial={{ height: 0 }}
                    animate={{ height: `${val}%` }}
                    transition={{
                      duration: 0.65,
                      delay: 0.2 + idx * 0.08,
                      ease: "easeOut",
                    }}
                    className={`w-full rounded-t-lg ${
                      idx === CHART_BARS.length - 1
                        ? "primary-gradient"
                        : "bg-indigo-500/25 dark:bg-indigo-400/25"
                    }`}
                  />
                </div>
              ))}
            </div>
          </div>

          {/* Task Status Rows */}
          <div className="mt-4 space-y-2.5">
            <div className="flex items-center justify-between rounded-xl border border-border/60 bg-surface-2/40 px-3.5 py-2.5">
              <div className="flex items-center gap-2.5 min-w-0">
                <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" />
                <span className="text-xs font-semibold text-foreground truncate">
                  JWT Auth & RBAC Middleware
                </span>
              </div>
              <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[10px] font-semibold text-emerald-600 dark:text-emerald-400 shrink-0">
                Completed
              </span>
            </div>

            <div className="flex items-center justify-between rounded-xl border border-blue-500/25 bg-blue-500/10 px-3.5 py-2.5">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="h-2.5 w-2.5 rounded-full bg-blue-500 animate-pulse shrink-0" />
                <span className="text-xs font-semibold text-foreground truncate">
                  API & PostgreSQL Indexing
                </span>
              </div>
              <span className="rounded-full bg-blue-500/20 px-2.5 py-0.5 text-[10px] font-semibold text-blue-600 dark:text-blue-300 shrink-0">
                In Progress
              </span>
            </div>
          </div>
        </motion.div>

        {/* Floating Top-Right Security Pill */}
        <motion.div
          initial={{ opacity: 0, x: 16 }}
          animate={{ opacity: 1, x: 0, y: [0, -7, 0] }}
          transition={{
            opacity: { duration: 0.5, delay: 0.3 },
            x: { duration: 0.5, delay: 0.3 },
            y: { duration: 4.5, repeat: Infinity, ease: "easeInOut" },
          }}
          className="hidden sm:flex absolute -top-5 -right-4 z-20 items-center gap-2.5 rounded-2xl glass-card px-3.5 py-2.5 shadow-lg"
        >
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-500/15 text-indigo-600 dark:text-indigo-400">
            <ShieldCheck className="h-4 w-4" />
          </div>
          <div>
            <p className="text-xs font-bold text-foreground">RBAC Enforced</p>
            <p className="text-[10px] text-muted">3 Isolated Role Tiers</p>
          </div>
        </motion.div>

        {/* Floating Bottom-Left Review Notification Card */}
        <motion.div
          initial={{ opacity: 0, x: -16 }}
          animate={{ opacity: 1, x: 0, y: [0, 7, 0] }}
          transition={{
            opacity: { duration: 0.5, delay: 0.4 },
            x: { duration: 0.5, delay: 0.4 },
            y: { duration: 5, repeat: Infinity, ease: "easeInOut" },
          }}
          className="hidden sm:flex absolute -bottom-5 -left-4 z-20 items-center gap-2.5 rounded-2xl glass-card px-3.5 py-2.5 shadow-lg"
        >
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-400">
            <Clock className="h-4 w-4" />
          </div>
          <div>
            <p className="text-xs font-bold text-foreground">Ready for Review</p>
            <p className="text-[10px] text-muted">PM approval updated live</p>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
