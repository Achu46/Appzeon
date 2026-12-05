"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  Clock,
  FolderKanban,
  History,
  ListChecks,
  PlayCircle,
  TrendingUp,
} from "lucide-react";
import api, { extractApiError } from "@/lib/api";
import DashboardCharts from "./DashboardCharts";
import { Badge, Button, Card, DashboardSkeleton, EmptyState, StatCard } from "./ui";

export default function DashboardView({ endpoint, subtitle }) {
  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ["dashboard", endpoint],
    queryFn: async () => {
      const res = await api.get(endpoint);
      return res.data;
    },
    staleTime: 30 * 1000,
    refetchInterval: 30 * 1000,
  });

  if (isLoading) {
    return <DashboardSkeleton />;
  }

  if (isError || !data) {
    return (
      <EmptyState
        title="Dashboard unavailable"
        description={extractApiError(error, "Could not fetch analytics metrics right now.")}
        action={<Button onClick={() => refetch()}>Retry</Button>}
      />
    );
  }

  const upcomingOrOverdue = data.upcoming_tasks || [];
  const recentLogs = data.recent_activity || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <p className="text-sm text-muted">{subtitle}</p>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/25 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
            Cached · 30s sync
          </span>
        </div>
        <div className="flex flex-wrap gap-2 w-full sm:w-auto">
          {endpoint !== "/api/dashboards/developer" ? (
            <Link href="/projects" className="flex-1 sm:flex-initial">
              <Button variant="secondary" size="sm" className="w-full sm:w-auto">
                <FolderKanban className="h-4 w-4" />
                Projects
              </Button>
            </Link>
          ) : null}
          <Link href="/tasks" className="flex-1 sm:flex-initial">
            <Button size="sm" className="w-full sm:w-auto">
              <ListChecks className="h-4 w-4" />
              {endpoint === "/api/dashboards/developer" ? "My Tasks" : "View Tasks"}
            </Button>
          </Link>
        </div>
      </div>

      {endpoint === "/api/dashboards/developer" && data.in_progress_tasks > 0 ? (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-blue-500/30 bg-blue-500/10 px-4 py-3 text-sm text-foreground">
          <div className="flex items-start sm:items-center gap-2.5 min-w-0">
            <span className="mt-1.5 sm:mt-0 h-2.5 w-2.5 rounded-full bg-blue-500 animate-pulse shrink-0" />
            <span className="break-words">
              You currently have <strong>{data.in_progress_tasks}</strong> active task
              {data.in_progress_tasks > 1 ? "s" : ""} <strong>In Progress</strong>.
            </span>
          </div>
          <Link href="/tasks" className="w-full sm:w-auto shrink-0">
            <Button size="sm" variant="primary" className="w-full sm:w-auto">
              Open My Tasks
            </Button>
          </Link>
        </div>
      ) : null}

      {/* Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Total Projects"
          value={data.total_projects}
          icon={FolderKanban}
          accentClass="from-indigo-500/15 to-violet-500/15 text-indigo-600 dark:text-indigo-400"
        />
        <StatCard
          label="Total Tasks"
          value={data.total_tasks}
          icon={ListChecks}
          accentClass="from-violet-500/15 to-purple-500/15 text-violet-600 dark:text-violet-400"
        />
        <StatCard
          label="Pending"
          value={data.pending_tasks}
          icon={Clock}
          accentClass="from-slate-500/15 to-slate-500/5 text-slate-600 dark:text-slate-300"
        />
        <StatCard
          label="In Progress"
          value={data.in_progress_tasks}
          icon={PlayCircle}
          accentClass="from-blue-500/15 to-sky-500/15 text-blue-600 dark:text-blue-400"
          valueClass="text-blue-600 dark:text-blue-400"
        />
        <StatCard
          label="In Review"
          value={data.in_review_tasks}
          icon={Clock}
          accentClass="from-amber-500/15 to-orange-500/15 text-amber-600 dark:text-amber-400"
          valueClass="text-amber-600 dark:text-amber-400"
        />
        <StatCard
          label="Completed"
          value={data.completed_tasks}
          icon={CheckCircle2}
          accentClass="from-emerald-500/15 to-teal-500/15 text-emerald-600 dark:text-emerald-400"
          valueClass="text-emerald-600 dark:text-emerald-400"
        />
        <StatCard
          label="Overdue"
          value={data.overdue_tasks}
          icon={AlertTriangle}
          accentClass="from-red-500/15 to-rose-500/15 text-red-600 dark:text-red-400"
          valueClass={data.overdue_tasks > 0 ? "text-red-600 dark:text-red-400" : "text-foreground"}
        />
        <StatCard
          label="Completion Rate"
          value={`${data.completion_percentage}%`}
          icon={TrendingUp}
          accentClass="from-indigo-500/20 to-emerald-500/15 text-indigo-600 dark:text-indigo-400"
        />
      </div>

      {/* Lazy-Loaded Recharts Analytics */}
      <DashboardCharts
        statusChart={data.status_chart}
        priorityChart={data.priority_chart}
        projectTasksChart={data.project_tasks_chart}
        trendChart={data.trend_chart}
      />

      {/* Upcoming / Overdue Tasks & Recent Activity Timeline */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Calendar className="h-4 w-4 text-primary" />
              <h3 className="text-base font-semibold text-foreground">
                Upcoming & Overdue Tasks
              </h3>
            </div>
            <Link href="/tasks" className="text-xs font-semibold text-primary hover:underline">
              See all
            </Link>
          </div>

          {upcomingOrOverdue.length === 0 ? (
            <EmptyState
              title="All caught up!"
              description="No pending or overdue tasks right now."
            />
          ) : (
            <div className="space-y-2.5">
              {upcomingOrOverdue.map((task) => (
                  <Link
                  key={task.id}
                  href={`/tasks/${task.id}`}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3 rounded-xl border border-border/70 bg-surface-2/40 p-3 hover:bg-surface-2 transition-colors"
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-foreground break-words sm:truncate">
                      {task.title}
                    </p>
                    <p className="text-xs text-muted mt-0.5 break-words sm:truncate">
                      {task.project_name || `Project #${task.project_id}`} · Due{" "}
                      <span className={task.is_overdue ? "text-red-500 font-semibold" : ""}>
                        {task.due_date || "No deadline"}
                      </span>
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                    <Badge label={task.priority} />
                    {task.is_overdue ? <Badge label="Overdue" /> : <Badge label={task.status} />}
                  </div>
                </Link>
              ))}
            </div>
          )}
        </Card>

        <Card>
          <div className="flex items-center gap-2 mb-4">
            <History className="h-4 w-4 text-primary" />
            <h3 className="text-base font-semibold text-foreground">Recent Activity Timeline</h3>
          </div>

          {recentLogs.length === 0 ? (
            <EmptyState
              icon={History}
              title="No activity yet"
              description="Task status changes and reassignments will appear here."
            />
          ) : (
            <ol className="relative border-l border-border ml-2 space-y-4">
              {recentLogs.map((log) => (
                <li key={log.id} className="ml-4">
                  <span className="absolute -left-1.5 mt-1.5 h-3 w-3 rounded-full border-2 border-surface bg-primary" />
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 sm:gap-2">
                    <Link
                      href={`/tasks/${log.task_id}`}
                      className="text-xs font-semibold text-foreground hover:text-primary hover:underline break-words sm:truncate min-w-0"
                    >
                      {log.task_title || `Task #${log.task_id}`} · {log.action}
                    </Link>
                    <span className="text-[11px] text-muted shrink-0">
                      {new Date(log.created_at).toLocaleString()}
                    </span>
                  </div>
                  <p className="text-xs text-muted mt-0.5 break-words">
                    {log.actor_name || "System"}
                    {log.old_value || log.new_value ? (
                      <>
                        {": "}
                        <span>{log.old_value ?? "—"}</span> →{" "}
                        <strong className="text-foreground">{log.new_value ?? "—"}</strong>
                      </>
                    ) : null}
                  </p>
                </li>
              ))}
            </ol>
          )}
        </Card>
      </div>
    </div>
  );
}
