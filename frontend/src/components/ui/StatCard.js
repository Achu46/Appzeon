"use client";

export default function StatCard({
  label,
  value,
  icon: Icon,
  trend,
  accentClass = "from-indigo-500/15 to-violet-500/10 text-indigo-600 dark:text-indigo-400",
  valueClass = "text-foreground",
}) {
  return (
    <div className="group rounded-xl border border-border bg-surface p-4 sm:p-5 shadow-sm hover:shadow-md transition-all duration-200">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted truncate">
            {label}
          </p>
          <p className={`mt-2 text-2xl sm:text-3xl font-bold tracking-tight ${valueClass}`}>
            {value}
          </p>
          {trend ? <p className="mt-1 text-xs text-muted">{trend}</p> : null}
        </div>
        {Icon ? (
          <div
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br ${accentClass}`}
          >
            <Icon className="h-5 w-5 stroke-[1.8]" />
          </div>
        ) : null}
      </div>
    </div>
  );
}
