"use client";

export default function ChartCard({ title, subtitle, rightSlot, children }) {
  return (
    <div className="rounded-xl border border-border bg-surface p-5 shadow-sm transition-colors duration-200">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="text-base font-semibold text-foreground">{title}</h3>
          {subtitle ? <p className="text-xs text-muted mt-0.5">{subtitle}</p> : null}
        </div>
        {rightSlot ? <div>{rightSlot}</div> : null}
      </div>
      {children}
    </div>
  );
}
