"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";

const PAGE_SIZE_OPTIONS = [5, 10, 20, 50];

export default function Pagination({
  page,
  totalPages,
  total,
  pageSize = 10,
  onPageChange,
  onPageSizeChange,
}) {
  const safeTotal = total || 0;
  const safeTotalPages = Math.max(1, totalPages || 1);
  const startItem = safeTotal === 0 ? 0 : (page - 1) * pageSize + 1;
  const endItem = Math.min(page * pageSize, safeTotal);

  const pageNumbers = [];
  const startPage = Math.max(1, page - 2);
  const endPage = Math.min(safeTotalPages, page + 2);
  for (let p = startPage; p <= endPage; p++) {
    pageNumbers.push(p);
  }

  return (
    <div className="mt-5 flex flex-col sm:flex-row sm:flex-wrap sm:items-center justify-between gap-3 rounded-xl border border-border bg-surface px-3.5 sm:px-4 py-3 text-sm shadow-sm">
      <div className="flex flex-wrap items-center justify-between sm:justify-start gap-3 text-xs sm:text-sm text-muted">
        <span>
          Showing <strong className="text-foreground">{startItem}</strong>–
          <strong className="text-foreground">{endItem}</strong> of{" "}
          <strong className="text-foreground">{safeTotal}</strong>
        </span>

        {onPageSizeChange ? (
          <label className="inline-flex items-center gap-1.5 text-xs text-muted">
            <span>Rows:</span>
            <select
              value={pageSize}
              onChange={(e) => onPageSizeChange(Number(e.target.value))}
              aria-label="Rows per page"
              className="h-9 sm:h-8 rounded-lg border border-border bg-surface-2 px-2 text-xs font-medium text-foreground focus:border-primary focus:outline-none"
            >
              {PAGE_SIZE_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </label>
        ) : null}
      </div>

      <div className="flex flex-wrap items-center justify-center sm:justify-end gap-1.5">
        <button
          type="button"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
          className="inline-flex h-10 sm:h-9 items-center gap-1 rounded-xl border border-border bg-surface px-2.5 sm:px-3 text-xs font-medium text-foreground hover:bg-surface-2 disabled:opacity-40 disabled:cursor-not-allowed transition-colors focus-ring"
        >
          <ChevronLeft className="h-4 w-4 stroke-[1.8]" />
          <span className="hidden sm:inline">Prev</span>
        </button>

        {pageNumbers.map((num) => (
          <button
            key={num}
            type="button"
            onClick={() => onPageChange(num)}
            aria-current={num === page ? "page" : undefined}
            className={`inline-flex h-10 min-w-[40px] sm:h-9 sm:min-w-[36px] items-center justify-center rounded-xl px-2.5 text-xs font-semibold transition-colors focus-ring ${
              num === page
                ? "primary-gradient text-white shadow-sm"
                : "border border-border bg-surface text-foreground hover:bg-surface-2"
            }`}
          >
            {num}
          </button>
        ))}

        <button
          type="button"
          disabled={page >= safeTotalPages}
          onClick={() => onPageChange(page + 1)}
          className="inline-flex h-10 sm:h-9 items-center gap-1 rounded-xl border border-border bg-surface px-2.5 sm:px-3 text-xs font-medium text-foreground hover:bg-surface-2 disabled:opacity-40 disabled:cursor-not-allowed transition-colors focus-ring"
        >
          <span className="hidden sm:inline">Next</span>
          <ChevronRight className="h-4 w-4 stroke-[1.8]" />
        </button>
      </div>
    </div>
  );
}
