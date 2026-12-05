"use client";

import {
  CheckCircle2,
  History,
  LayoutDashboard,
  ListChecks,
  ShieldCheck,
} from "lucide-react";
import AppLogo from "./AppLogo";

const HIGHLIGHTS = [
  {
    icon: ShieldCheck,
    title: "Role-Based Access Control",
    desc: "Strict Admin, Project Manager, and Developer permissions enforced server-side.",
  },
  {
    icon: ListChecks,
    title: "Live Task & Grid Tracking",
    desc: "Move tasks from Pending to In Progress, In Review, and Completed.",
  },
  {
    icon: LayoutDashboard,
    title: "Real-Time Analytics Dashboards",
    desc: "DB-aggregated KPIs, priority bars, status donuts, and completion trends.",
  },
  {
    icon: History,
    title: "Complete Activity Audit Trail",
    desc: "Automatic tracking of status transitions, assignments, and comments.",
  },
  {
    icon: CheckCircle2,
    title: "Secure JWT & Bcrypt Auth",
    desc: "Industry-standard password hashing with automatic session protection.",
  },
];

export default function AuthShowcasePanel({
  headline = "Ship projects faster with total team clarity.",
  subtext = "One unified workspace for Admins, Project Managers, and Developers.",
}) {
  return (
    <div className="relative flex flex-col justify-between overflow-hidden primary-gradient p-6 sm:p-10 lg:p-12 text-white">
      <div
        className="pointer-events-none absolute -top-24 -right-24 h-72 w-72 rounded-full bg-white/10 blur-3xl"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute -bottom-24 -left-24 h-72 w-72 rounded-full bg-indigo-950/30 blur-3xl"
        aria-hidden="true"
      />

      <div className="relative z-10">
        <AppLogo onGradient />

        <h2 className="mt-8 text-2xl sm:text-3xl font-bold leading-tight tracking-tight">
          {headline}
        </h2>
        <p className="mt-3 text-sm sm:text-base text-indigo-100/90 max-w-md">
          {subtext}
        </p>

        <div className="mt-8 space-y-4">
          {HIGHLIGHTS.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="flex items-start gap-3.5 rounded-xl bg-white/10 backdrop-blur-sm border border-white/15 p-3.5"
              >
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white/15">
                  <Icon className="h-4 w-4 stroke-[2]" />
                </div>
                <div>
                  <p className="text-sm font-semibold">{item.title}</p>
                  <p className="text-xs text-indigo-100/85 mt-0.5">{item.desc}</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Floating decorative preview card */}
      <div className="relative z-10 mt-8 hidden sm:grid grid-cols-3 gap-3">
        <div className="rounded-xl bg-white/12 backdrop-blur-md border border-white/20 p-3">
          <p className="text-[11px] text-indigo-100">Completion</p>
          <p className="text-lg font-bold mt-0.5">94.2%</p>
        </div>
        <div className="rounded-xl bg-white/12 backdrop-blur-md border border-white/20 p-3">
          <p className="text-[11px] text-indigo-100">Active Sprints</p>
          <p className="text-lg font-bold mt-0.5">12</p>
        </div>
        <div className="rounded-xl bg-white/12 backdrop-blur-md border border-white/20 p-3">
          <p className="text-[11px] text-indigo-100">RBAC Roles</p>
          <p className="text-lg font-bold mt-0.5">3 Tiers</p>
        </div>
      </div>
    </div>
  );
}
