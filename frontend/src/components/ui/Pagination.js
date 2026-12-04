"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";

export default function Pagination({ page, totalPages, total, onPageChange }) {
  if (!total || totalPages <= 1) {
    return (
      <div className="mt-4 flex items-center justify-between text-xs text-muted">
        <span>Total: {total || 0}</span>
      </div>
    );
  }

  return (
    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4 text-sm">
      <span className="text-muted">
        Page <strong className="text-foreground">{page}</strong> of{" "}
        <strong className="text-foreground">{totalPages}</strong> ({total} total)
      </span>
      <div className="flex items-center gap-2">
        <button
          type="button"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
          className="inline-flex h-10 items-center gap-1 rounded-xl border border-border bg-surface px-3 text-xs font-medium text-foreground hover:bg-surface-2 disabled:opacity-40 disabled:cursor-not-allowed transition-colors focus-ring"
        >
          <ChevronLeft className="h-4 w-4 stroke-[1.8]" />
          Previous
        </button>
        <button
          type="button"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
          className="inline-flex h-10 items-center gap-1 rounded-xl border border-border bg-surface px-3 text-xs font-medium text-foreground hover:bg-surface-2 disabled:opacity-40 disabled:cursor-not-allowed transition-colors focus-ring"
        >
          Next
          <ChevronRight className="h-4 w-4 stroke-[1.8]" />
        </button>
      </div>
    </div>
  );
}
