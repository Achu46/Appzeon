"use client";

export default function DataTable({
  columns,
  data,
  keyField = "id",
  getRowClassName,
  mobileCardRender,
}) {
  return (
    <>
      {/* Desktop / Tablet Table */}
      <div className="hidden md:block overflow-x-auto rounded-xl border border-border bg-surface shadow-sm">
        <table className="min-w-full divide-y divide-border text-sm">
          <thead className="bg-surface-2/60">
            <tr>
              {columns.map((col) => (
                <th
                  key={col.key}
                  className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-muted whitespace-nowrap"
                >
                  {col.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-border/70 bg-surface">
            {data.map((row) => {
              const extra = getRowClassName ? getRowClassName(row) : "";
              return (
                <tr
                  key={row[keyField]}
                  className={`hover:bg-surface-2/50 transition-colors duration-150 ${extra}`}
                >
                  {columns.map((col) => (
                    <td key={col.key} className="px-4 py-3.5 text-foreground align-middle">
                      {col.render ? col.render(row) : row[col.key]}
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Mobile Stacked Cards */}
      <div className="md:hidden space-y-3">
        {data.map((row) => {
          const extra = getRowClassName ? getRowClassName(row) : "";
          if (mobileCardRender) {
            return (
              <div
                key={row[keyField]}
                className={`rounded-xl border border-border bg-surface p-4 shadow-sm ${extra}`}
              >
                {mobileCardRender(row)}
              </div>
            );
          }
          return (
            <div
              key={row[keyField]}
              className={`rounded-xl border border-border bg-surface p-4 shadow-sm space-y-2.5 ${extra}`}
            >
              {columns.map((col) => (
                <div
                  key={col.key}
                  className="flex items-start justify-between gap-3 text-sm border-b border-border/50 last:border-b-0 pb-2.5 last:pb-0"
                >
                  <span className="text-xs font-semibold uppercase tracking-wide text-muted shrink-0 pt-0.5">
                    {col.header}
                  </span>
                  <div className="flex flex-wrap justify-end text-right text-foreground min-w-0 break-words">
                    {col.render ? col.render(row) : row[col.key]}
                  </div>
                </div>
              ))}
            </div>
          );
        })}
      </div>
    </>
  );
}
