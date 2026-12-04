"use client";

export default function Card({ children, className = "", padding = "p-5" }) {
  return (
    <div
      className={`rounded-xl border border-border bg-surface shadow-sm transition-colors duration-200 ${padding} ${className}`}
    >
      {children}
    </div>
  );
}
