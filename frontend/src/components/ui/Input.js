"use client";

import { forwardRef } from "react";

const Input = forwardRef(function Input(
  { label, error, hint, leftIcon: LeftIcon, rightElement, className = "", id, ...props },
  ref
) {
  const inputId = id || props.name;
  return (
    <div className="w-full">
      {label ? (
        <label
          htmlFor={inputId}
          className="block text-sm font-medium text-foreground mb-1.5"
        >
          {label}
        </label>
      ) : null}
      <div className="relative flex items-center">
        {LeftIcon ? (
          <LeftIcon className="pointer-events-none absolute left-3 h-4 w-4 text-muted stroke-[1.8]" />
        ) : null}
        <input
          ref={ref}
          id={inputId}
          className={`w-full rounded-xl border bg-surface px-3.5 py-2.5 text-sm text-foreground placeholder:text-muted transition-colors duration-200 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 disabled:opacity-60 ${
            LeftIcon ? "pl-10" : ""
          } ${rightElement ? "pr-10" : ""} ${
            error ? "border-red-500 focus:border-red-500 focus:ring-red-500/20" : "border-border"
          } ${className}`}
          {...props}
        />
        {rightElement ? (
          <div className="absolute right-2.5 flex items-center">{rightElement}</div>
        ) : null}
      </div>
      {error ? <p className="mt-1 text-xs text-red-500">{error}</p> : null}
      {!error && hint ? <p className="mt-1 text-xs text-muted">{hint}</p> : null}
    </div>
  );
});

export default Input;
