"use client";

import { useRef, type ComponentProps, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { DataTable } from "./data-table";
import { Pagination } from "./pagination";

interface InboxTableProps<T> extends ComponentProps<typeof Pagination>,
  Pick<ComponentProps<typeof DataTable<T>>, "columns" | "rows" | "getRowId" | "sort" | "onSortChange"> {
  title: string;
  empty: ReactNode;
}

export function InboxTable<T>({ title, columns, rows, getRowId, empty, sort, onSortChange, onPageChange, ...pagination }: InboxTableProps<T>) {
  const list = useRef<HTMLElement>(null);

  return (
    <section ref={list} aria-label={title} className="@container min-w-0">
      <DataTable
        caption={title}
        columns={columns}
        rows={rows}
        getRowId={getRowId}
        empty={empty}
        sort={sort}
        onSortChange={onSortChange}
        className={cn(
          "@3xl:[&_tr>*]:px-2 @3xl:[&_tr>*:first-child]:pl-3 @min-[56rem]:[&_tr>*]:px-3",
          "@max-3xl:[--cell-hover:transparent] @max-3xl:[&_tbody_tr]:rounded-lg @max-3xl:[&_tbody_tr]:px-3 @max-3xl:[&_tbody_tr:hover]:bg-row-hover @max-3xl:[&_tbody_tr]:flex @max-3xl:[&_tbody_tr]:h-auto @max-3xl:[&_tbody_tr]:flex-wrap",
          "@max-3xl:[&_tbody_tr]:items-center @max-3xl:[&_tbody_tr]:gap-x-4 @max-3xl:[&_tbody_tr]:py-3",
          "@max-3xl:[&_td]:px-0 @max-3xl:[&_td]:py-1",
          onSortChange
            ? "@max-3xl:[&_thead_tr]:flex @max-3xl:[&_th]:flex @max-3xl:[&_th]:items-center @max-3xl:[&_th]:px-2 @max-3xl:[&_th:first-child]:flex-1 @max-3xl:[&_th:first-child]:whitespace-normal @max-3xl:[&_th:not(:first-child):not([aria-sort])]:sr-only"
            : "@max-3xl:[&_thead]:sr-only",
        )}
      />
      {pagination.total > 0 && (
        <Pagination
          {...pagination}
          onPageChange={(next) => {
            onPageChange(next);
            if (list.current && list.current.getBoundingClientRect().top < 0) {
              list.current.scrollIntoView({ block: "start" });
            }
          }}
        />
      )}
    </section>
  );
}
