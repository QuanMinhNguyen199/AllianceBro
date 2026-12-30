"use client";

import Link from "next/link";
import { useRef, type ComponentProps, type ReactNode } from "react";
import { Tooltip } from "radix-ui";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { DataTable } from "./data-table";
import { Pagination } from "./pagination";

interface InboxTableProps<T> extends ComponentProps<typeof Pagination>,
  Pick<ComponentProps<typeof DataTable<T>>, "columns" | "rows" | "getRowId" | "onRowClick" | "sort" | "onSortChange"> {
  title: string;
  empty: ReactNode;
}

export function InboxTable<T>({ title, columns, rows, getRowId, onRowClick, empty, sort, onSortChange, onPageChange, ...pagination }: InboxTableProps<T>) {
  const list = useRef<HTMLElement>(null);

  return (
    <section ref={list} aria-label={title} className="@container min-w-0">
      <Tooltip.Provider delayDuration={250}>
        <DataTable
          caption={title}
          columns={columns}
          rows={rows}
          getRowId={getRowId}
          onRowClick={onRowClick}
          empty={empty}
          sort={sort}
          onSortChange={onSortChange}
          className={cn(
            "[&_tr>*:first-child]:pl-0 [&_tr>*:last-child]:pr-0 @3xl:[&_tr>*]:px-2 @min-[56rem]:[&_tr>*]:px-3",
            "@max-3xl:[&_tbody_tr]:flex @max-3xl:[&_tbody_tr]:h-auto @max-3xl:[&_tbody_tr]:flex-wrap",
            "@max-3xl:[&_tbody_tr]:items-center @max-3xl:[&_tbody_tr]:gap-x-4 @max-3xl:[&_tbody_tr]:py-3",
            "@max-3xl:[&_td]:px-0 @max-3xl:[&_td]:py-1",
            onSortChange
              ? "@max-3xl:[&_thead_tr]:flex @max-3xl:[&_th]:flex @max-3xl:[&_th]:items-center @max-3xl:[&_th]:px-2 @max-3xl:[&_th:first-child]:flex-1 @max-3xl:[&_th:first-child]:whitespace-normal @max-3xl:[&_th:not(:first-child):not([aria-sort])]:sr-only"
              : "@max-3xl:[&_thead]:sr-only",
          )}
        />
      </Tooltip.Provider>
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

type TableActionProps = {
  label: string;
  context: string;
  children: ReactNode;
} & ({ onClick: () => void; href?: never } | { href: string; onClick?: never });

export function TableAction({ label, context, onClick, href, children }: TableActionProps) {
  return (
    <Tooltip.Root>
      <Tooltip.Trigger asChild>
        <Button
          asChild={href !== undefined}
          type={href === undefined ? "button" : undefined}
          variant="ghost"
          size="icon"
          className="size-9 cursor-pointer hover:bg-accent hover:text-primary"
          aria-label={label + " · " + context}
          onClick={(event) => { event.stopPropagation(); onClick?.(); }}
        >
          {href !== undefined ? <Link href={href}>{children}</Link> : children}
        </Button>
      </Tooltip.Trigger>
      <Tooltip.Portal>
        <Tooltip.Content
          side="top"
          sideOffset={4}
          collisionPadding={8}
          className="z-50 rounded-lg bg-foreground px-2.5 py-1.5 text-sm text-background shadow-lg"
        >
          {label}
          <Tooltip.Arrow width={12} height={6} className="fill-foreground" />
        </Tooltip.Content>
      </Tooltip.Portal>
    </Tooltip.Root>
  );
}

// The single action of a row, written out. Rows with several actions use TableAction icons.
export function RowAction({ label, context, href, onClick }: { label: string; context: string } & ({ onClick: () => void; href?: never } | { href: string; onClick?: never })) {
  const props = { "aria-label": label + " · " + context, className: "h-8 px-2 text-primary hover:bg-accent hover:text-primary", variant: "ghost" } as const;
  return href === undefined
    ? <Button type="button" {...props} onClick={(event) => { event.stopPropagation(); onClick?.(); }}>{label}</Button>
    : <Button asChild {...props}><Link href={href} onClick={(event) => event.stopPropagation()}>{label}</Link></Button>;
}
