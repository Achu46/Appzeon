"use client";

import { forwardRef } from "react";
import { Loader2 } from "lucide-react";

const VARIANTS = {
  primary:
    "primary-gradient text-white shadow-sm hover:opacity-95 active:scale-[0.99]",
  secondary:
    "bg-surface text-foreground border border-border hover:bg-surface-2",
  ghost:
    "bg-transparent text-muted hover:text-foreground hover:bg-surface-2",
  danger:
    "bg-red-600 text-white hover:bg-red-700 shadow-sm",
  success:
    "bg-emerald-600 text-white hover:bg-emerald-700 shadow-sm",
  warning:
    "bg-amber-500 text-white hover:bg-amber-600 shadow-sm",
};

const SIZES = {
  sm: "min-h-[44px] sm:min-h-0 h-11 sm:h-9 px-3 text-xs rounded-lg gap-1.5",
  md: "min-h-[44px] sm:min-h-0 h-11 sm:h-10 px-4 text-sm rounded-xl gap-2",
  lg: "min-h-[44px] h-11 px-5 text-sm rounded-xl gap-2",
};

const Button = forwardRef(function Button(
  {
    variant = "primary",
    size = "md",
    loading = false,
    disabled = false,
    className = "",
    children,
    type = "button",
    ...props
  },
  ref
) {
  return (
    <button
      ref={ref}
      type={type}
      disabled={disabled || loading}
      className={`inline-flex items-center justify-center font-semibold transition-all duration-200 focus-ring disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap ${
        VARIANTS[variant] || VARIANTS.primary
      } ${SIZES[size] || SIZES.md} ${className}`}
      {...props}
    >
      {loading ? <Loader2 className="h-4 w-4 animate-spin shrink-0" /> : null}
      {children}
    </button>
  );
});

export default Button;
