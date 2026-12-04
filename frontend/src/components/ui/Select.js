"use client";

import { forwardRef } from "react";

const Select = forwardRef(function Select(
  { label, error, children, className = "", id, ...props },
  ref
) {
  const selectId = id || props.name;
  return (
    <div className="w-full">
      {label ? (
        <label
          htmlFor={selectId}
          className="block text-sm font-medium text-foreground mb-1.5"
        >
          {label}
        </label>
      ) : null}
      <select
        ref={ref}
        id={selectId}
        className={`w-full rounded-xl border bg-surface px-3.5 py-2.5 text-sm text-foreground transition-colors duration-200 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 disabled:opacity-60 ${
          error ? "border-red-500" : "border-border"
        } ${className}`}
        {...props}
      >
        {children}
      </select>
      {error ? <p className="mt-1 text-xs text-red-500">{error}</p> : null}
    </div>
  );
});

export default Select;
