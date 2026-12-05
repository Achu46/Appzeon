"use client";

export default function Tabs({ tabs, activeTab, onChange, className = "" }) {
  return (
    <div
      role="tablist"
      className={`inline-flex flex-wrap sm:flex-nowrap items-center gap-1 rounded-xl border border-border bg-surface-2 p-1 max-w-full ${className}`}
    >
      {tabs.map((tab) => {
        const isActive = tab.value === activeTab;
        const Icon = tab.icon;
        return (
          <button
            key={tab.value}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => onChange(tab.value)}
            className={`inline-flex min-h-[40px] sm:min-h-0 h-10 sm:h-9 items-center justify-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition-all duration-200 focus-ring whitespace-nowrap flex-1 sm:flex-initial ${
              isActive
                ? "bg-surface text-foreground shadow-sm"
                : "text-muted hover:text-foreground"
            }`}
          >
            {Icon ? <Icon className="h-3.5 w-3.5 stroke-[1.8]" /> : null}
            {tab.label}
          </button>
        );
      })}
    </div>
  );
}
