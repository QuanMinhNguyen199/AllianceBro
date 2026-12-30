"use client";

import type { ReactNode } from "react";
import { Triangle } from "lucide-react";
import { EmptyState } from "@/components/shared/feedback/empty-state";
import { ErrorState } from "@/components/shared/feedback/error-state";
import { LoadingState } from "@/components/shared/feedback/loading-state";
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { noOrphan } from "@/lib/no-orphan";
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
  // Totals by column id, shown as the last row.
  footer?: Record<string, ReactNode>;
  caption?: string;
  className?: string;
}

const ALIGN = { left: "text-left", right: "text-right", center: "text-center" } as const;

// asc -> desc -> none
const nextSort = (current: SortState | null | undefined, columnId: string): SortState | null => {
  if (current?.columnId !== columnId) return { columnId, direction: "asc" };
  return current.direction === "asc" ? { columnId, direction: "desc" } : null;
};

const cellText = (value: ReactNode) => (typeof value === "string" ? noOrphan(value) : value);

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
  footer,
  caption,
  className,
}: DataTableProps<T>) {
  let body: ReactNode = null;
  if (loading) body = <LoadingState />;
  else if (error) body = <ErrorState message={error} onRetry={onRetry} />;
  else if (rows.length === 0) body = empty ?? <EmptyState />;

  return (
    <div className={cn("overflow-hidden border-b bg-card", className)}>
      <Table>
        {caption && <caption className="sr-only">{caption}</caption>}
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            {columns.map((col) => {
              const active = sort?.columnId === col.id ? sort.direction : undefined;
              const ariaSort = active === "asc" ? "ascending" : active === "desc" ? "descending" : undefined;
              return (
                <TableHead
                  key={col.id}
                  aria-sort={col.sortable && onSortChange ? (ariaSort ?? "none") : undefined}
                  className={cn("h-10 px-3 font-medium text-muted-foreground", ALIGN[col.align ?? "left"], col.className)}
                >
                  {col.sortable && onSortChange ? (
                    <button
                      type="button"
                      onClick={() => onSortChange(nextSort(sort, col.id))}
                      className="flex cursor-pointer items-center gap-2 rounded-sm py-2 outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      {noOrphan(col.header)}
                      <span aria-hidden className="flex shrink-0 flex-col gap-0.5">
                        <Triangle className={cn("h-1.5 w-2.5 fill-current", active !== "asc" && "opacity-35")} strokeWidth={0} />
                        <Triangle className={cn("h-1.5 w-2.5 rotate-180 fill-current", active !== "desc" && "opacity-35")} strokeWidth={0} />
                      </span>
                    </button>
                  ) : (
                    noOrphan(col.header)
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
                    className={cn("px-3 py-2.5 whitespace-normal text-foreground", ALIGN[col.align ?? "left"], col.className)}
                  >
                    {cellText(col.cell(row))}
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        )}
        {!body && footer && (
          <TableFooter>
            <TableRow className="hover:bg-transparent">
              {columns.map((col) => (
                <TableCell key={col.id} className={cn("px-3 py-2.5 font-semibold text-foreground", ALIGN[col.align ?? "left"], col.className)}>
                  {footer[col.id]}
                </TableCell>
              ))}
            </TableRow>
          </TableFooter>
        )}
      </Table>
      {body && <div className={loading ? "p-4" : undefined}>{body}</div>}
    </div>
  );
}
