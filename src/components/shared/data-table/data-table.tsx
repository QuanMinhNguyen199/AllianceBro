"use client";

import type { ReactNode } from "react";
import { Table, UnstyledButton } from "@mantine/core";
import { Triangle } from "lucide-react";
import { EmptyState } from "@/components/shared/feedback/empty-state";
import { ErrorState } from "@/components/shared/feedback/error-state";
import { LoadingState } from "@/components/shared/feedback/loading-state";
import { TableFrame } from "./table-frame";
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
  // Heading only for screen readers, e.g. above a column of menus.
  hideHeader?: boolean;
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
      <TableFrame>
        {caption && <caption className="sr-only">{caption}</caption>}
        <Table.Thead>
          <Table.Tr className="hover:bg-transparent">
            {columns.map((col) => {
              const active = sort?.columnId === col.id ? sort.direction : undefined;
              const ariaSort = active === "asc" ? "ascending" : active === "desc" ? "descending" : undefined;
              return (
                <Table.Th
                  key={col.id}
                  aria-sort={col.sortable && onSortChange ? (ariaSort ?? "none") : undefined}
                  className={cn("h-10 px-3 font-medium text-muted-foreground", ALIGN[col.align ?? "left"], col.className)}
                >
                  {col.sortable && onSortChange ? (
                    <UnstyledButton
                      onClick={() => onSortChange(nextSort(sort, col.id))}
                      className="flex items-center gap-2 rounded-sm py-2 text-inherit hover:text-foreground"
                    >
                      {noOrphan(col.header)}
                      <span aria-hidden className="flex shrink-0 flex-col gap-0.5">
                        <Triangle className={cn("h-1.5 w-2.5 fill-current", active !== "asc" && "opacity-35")} strokeWidth={0} />
                        <Triangle className={cn("h-1.5 w-2.5 rotate-180 fill-current", active !== "desc" && "opacity-35")} strokeWidth={0} />
                      </span>
                    </UnstyledButton>
                  ) : col.hideHeader ? (
                    <span className="sr-only">{col.header}</span>
                  ) : (
                    noOrphan(col.header)
                  )}
                </Table.Th>
              );
            })}
          </Table.Tr>
        </Table.Thead>
        {!body && (
          <Table.Tbody>
            {rows.map((row) => (
              <Table.Tr
                key={getRowId(row)}
                className="border-b border-border hover:bg-row-hover"
              >
                {columns.map((col) => (
                  <Table.Td
                    key={col.id}
                    className={cn("px-3 whitespace-normal text-foreground", ALIGN[col.align ?? "left"], col.className)}
                  >
                    {cellText(col.cell(row))}
                  </Table.Td>
                ))}
              </Table.Tr>
            ))}
          </Table.Tbody>
        )}
        {!body && footer && (
          <Table.Tfoot>
            <Table.Tr className="hover:bg-transparent">
              {columns.map((col) => (
                <Table.Td key={col.id} className={cn("px-3 font-semibold text-foreground", ALIGN[col.align ?? "left"], col.className)}>
                  {footer[col.id]}
                </Table.Td>
              ))}
            </Table.Tr>
          </Table.Tfoot>
        )}
      </TableFrame>
      {body && <div className={loading ? "p-4" : undefined}>{body}</div>}
    </div>
  );
}
