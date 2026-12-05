"use client";

import Tooltip from "./Tooltip";

const VARIANTS = {
  default: "text-muted hover:text-foreground hover:bg-surface-2 border-transparent",
  outline: "text-foreground bg-surface border-border hover:bg-surface-2",
  primary: "text-indigo-600 dark:text-indigo-400 hover:bg-indigo-500/10 border-transparent",
  danger: "text-red-600 dark:text-red-400 hover:bg-red-500/10 border-transparent",
  success: "text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/10 border-transparent",
};

export default function IconButton({
  icon: Icon,
  label,
  variant = "default",
  onClick,
  disabled = false,
  className = "",
  type = "button",
}) {
  return (
    <Tooltip content={label}>
      <button
        type={type}
        onClick={onClick}
        disabled={disabled}
        aria-label={label}
        className={`inline-flex h-11 w-11 min-h-[44px] min-w-[44px] sm:h-9 sm:w-9 sm:min-h-[36px] sm:min-w-[36px] items-center justify-center rounded-lg border transition-colors duration-200 focus-ring disabled:opacity-40 disabled:cursor-not-allowed shrink-0 ${
          VARIANTS[variant] || VARIANTS.default
        } ${className}`}
      >
        {Icon ? <Icon className="h-4 w-4 stroke-[1.8]" /> : null}
      </button>
    </Tooltip>
  );
}
