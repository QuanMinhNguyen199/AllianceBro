"use client";

import type { ReactNode } from "react";
import { Triangle } from "lucide-react";
import { EmptyState } from "@/classic/components/shared/feedback/empty-state";
import { ErrorState } from "@/classic/components/shared/feedback/error-state";
import { LoadingState } from "@/classic/components/shared/feedback/loading-state";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/classic/components/ui/table";
import { cn } from "@/lib/utils";

export type SortDirection = "asc" | "desc";

export interface SortState {
  columnId: string;
  direction: SortDirection;
}

export interface DataTableColumn<T> {
  id: string;
  header: string;
  cell: (row: T) => ReactNode;
  // Sorting is done by the screen/API; the table only reports clicks.
  sortable?: boolean;
  align?: "left" | "right" | "center";
  className?: string;
}

interface DataTableProps<T> {
  columns: DataTableColumn<T>[];
  rows: T[];
  getRowId: (row: T) => string;
  loading?: boolean;
  // User-facing message; the table shows ErrorState instead of rows.
  error?: string | null;
  onRetry?: () => void;
  // Defaults to the generic "no data" state; pass a no-results EmptyState when filters are active.
  empty?: ReactNode;
  sort?: SortState | null;
  onSortChange?: (sort: SortState | null) => void;
  onRowClick?: (row: T) => void;
  caption?: string;
  className?: string;
}

const ALIGN = { left: "text-left", right: "text-right", center: "text-center" } as const;

// asc -> desc -> none
const nextSort = (current: SortState | null | undefined, columnId: string): SortState | null => {
  if (current?.columnId !== columnId) return { columnId, direction: "asc" };
  return current.direction === "asc" ? { columnId, direction: "desc" } : null;
};

export function DataTable<T>({
  columns,
  rows,
  getRowId,
  loading = false,
  error,
  onRetry,
  empty,
  sort,
  onSortChange,
  onRowClick,
  caption,
  className,
}: DataTableProps<T>) {
  let body: ReactNode = null;
  if (loading) body = <LoadingState />;
  else if (error) body = <ErrorState message={error} onRetry={onRetry} />;
  else if (rows.length === 0) body = empty ?? <EmptyState />;

  return (
    <div className={cn("overflow-hidden rounded-t-lg border-b bg-card", className)}>
      <Table>
        {caption && <caption className="sr-only">{caption}</caption>}
        <TableHeader className="bg-accent [&_tr]:border-0">
          <TableRow className="hover:bg-transparent">
            {columns.map((col) => {
              const active = sort?.columnId === col.id ? sort.direction : undefined;
              const ariaSort = active === "asc" ? "ascending" : active === "desc" ? "descending" : undefined;
              return (
                <TableHead
                  key={col.id}
                  aria-sort={col.sortable && onSortChange ? (ariaSort ?? "none") : undefined}
                  className={cn("relative h-[3.25rem] px-4 font-semibold text-accent-foreground not-last:after:absolute not-last:after:inset-y-1/3 not-last:after:right-0 not-last:after:w-px not-last:after:bg-primary/10", ALIGN[col.align ?? "left"], col.className)}
                >
                  {col.sortable && onSortChange ? (
                    <button
                      type="button"
                      onClick={() => onSortChange(nextSort(sort, col.id))}
                      className="flex w-full items-center justify-between gap-3 rounded-sm py-3 outline-none hover:text-primary-hover focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      {col.header}
                      <span aria-hidden className="flex shrink-0 flex-col gap-0.5">
                        <Triangle className={cn("h-1.5 w-2.5 fill-current", active !== "asc" && "opacity-35")} strokeWidth={0} />
                        <Triangle className={cn("h-1.5 w-2.5 rotate-180 fill-current", active !== "desc" && "opacity-35")} strokeWidth={0} />
                      </span>
                    </button>
                  ) : (
                    col.header
                  )}
                </TableHead>
              );
            })}
          </TableRow>
        </TableHeader>
        {!body && (
          <TableBody>
            {rows.map((row) => (
              <TableRow
                key={getRowId(row)}
                onClick={onRowClick ? () => onRowClick(row) : undefined}
                onKeyDown={
                  onRowClick
                    ? (e) => {
                        if (e.target !== e.currentTarget) return;
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          onRowClick(row);
                        }
                      }
                    : undefined
                }
                tabIndex={onRowClick ? 0 : undefined}
                className={cn(
                  "h-table-row border-b border-border hover:bg-row-hover active:bg-row-pressed",
                  onRowClick && "cursor-pointer outline-none focus-visible:bg-row-hover",
                )}
              >
                {columns.map((col) => (
                  <TableCell
                    key={col.id}
                    className={cn("px-4 py-3.5 whitespace-normal text-foreground", ALIGN[col.align ?? "left"], col.className)}
                  >
                    {col.cell(row)}
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        )}
      </Table>
      {body && <div className={loading ? "p-4" : undefined}>{body}</div>}
    </div>
  );
}
