"use client";

import { useState, type ComponentProps } from "react";
import { cn } from "@/lib/utils";
import { DataTable } from "./data-table";
import { Pagination } from "./pagination";
import { getPageCount } from "@/components/shared/data-table/pagination-range";

const PAGE_SIZE = 10;

export const dashboardTableStyle = cn(
  "tabular-nums [&_th]:whitespace-normal [&_tr>*]:px-3 [&_td]:py-2.5 [&_td]:wrap-anywhere",
  "[&_tr>*:first-child]:sticky [&_tr>*:first-child]:left-0 [&_tr>*:first-child]:z-10",
  "[&_tr>*:first-child]:w-[23%] [&_tr>*:first-child]:min-w-28 [&_tr>*:first-child]:max-w-52",
  "[&_th:first-child]:bg-accent [&_td:first-child]:bg-card [&_tr:hover>td:first-child]:bg-row-hover",
  "[&_td>span]:whitespace-normal",
);

export function DashboardTable<T>({ rows, ...props }: Pick<ComponentProps<typeof DataTable<T>>, "columns" | "rows" | "getRowId" | "caption" | "empty">) {
  const [page, setPage] = useState(1);
  const current = Math.min(page, getPageCount(rows.length, PAGE_SIZE));
  return (
    <>
      <DataTable {...props} className={cn(dashboardTableStyle, "[&_table]:min-w-[40rem]")} rows={rows.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE)} />
      {rows.length > 0 && <Pagination className="py-0" page={current} pageSize={PAGE_SIZE} total={rows.length} onPageChange={setPage} />}
    </>
  );
}
