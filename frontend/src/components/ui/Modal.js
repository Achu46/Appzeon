"use client";

import { useEffect } from "react";
import { X } from "lucide-react";

export default function Modal({ isOpen, title, description, onClose, maxWidth = "max-w-lg", children }) {
  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e) => {
      if (e.key === "Escape") onClose?.();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose?.();
      }}
    >
      <div
        className={`w-full ${maxWidth} max-h-[90vh] overflow-y-auto rounded-2xl border border-border bg-surface text-foreground shadow-2xl transition-all duration-200`}
      >
        <div className="flex items-start justify-between gap-3 border-b border-border px-4 sm:px-5 py-3.5 sm:py-4">
          <div className="min-w-0">
            <h3 className="text-base font-semibold text-foreground break-words">{title}</h3>
            {description ? (
              <p className="mt-0.5 text-xs text-muted break-words">{description}</p>
            ) : null}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="inline-flex h-11 w-11 sm:h-9 sm:w-9 items-center justify-center rounded-lg text-muted hover:bg-surface-2 hover:text-foreground transition-colors focus-ring shrink-0"
          >
            <X className="h-4 w-4 stroke-[1.8]" />
          </button>
        </div>
        <div className="p-4 sm:p-5">{children}</div>
      </div>
    </div>
  );
}
