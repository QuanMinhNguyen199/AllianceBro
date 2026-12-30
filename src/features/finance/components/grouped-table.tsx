"use client";

import { useState, type ReactNode } from "react";
import { Table, UnstyledButton } from "@mantine/core";
import { ChevronRight } from "lucide-react";
import { TableFrame } from "@/components/shared/data-table/table-frame";
import { budgetHead } from "./budget-section";
import { cn } from "@/lib/utils";

// Table whose rows are grouped under collapsible header rows (cost items by group, items by Business Case).

export interface GroupedTableColumn<T> {
  id: string;
  header: string;
  cell: (row: T) => ReactNode;
  align?: "left" | "right";
  // Fixed width such as "w-[20%]", so folding a group does not move the columns; one column stays free.
  width?: string;
}

export interface GroupedTableGroup<T> {
  id: string;
  label: ReactNode;
  total: ReactNode;
  rows: T[];
}

interface GroupedTableProps<T> {
  caption: string;
  columns: GroupedTableColumn<T>[];
  groups: GroupedTableGroup<T>[];
  getRowId: (row: T) => string;
  empty: ReactNode;
  expandLabel: string;
  collapseLabel: string;
}

export function GroupedTable<T>({ caption, columns, groups, getRowId, empty, expandLabel, collapseLabel }: GroupedTableProps<T>) {
  const hasActions = columns.at(-1)?.id === "actions";
  // Collapsed by default, like the Canvas app.
  const [open, setOpen] = useState<Set<string>>(new Set());
  const toggle = (id: string) =>
    setOpen((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  if (groups.length === 0) return <>{empty}</>;

  return (
    <TableFrame className="overflow-hidden border-b @3xl:min-w-[60rem] @3xl:table-fixed @max-3xl:block @max-3xl:[&_tbody]:block @max-3xl:[&_tr]:flex @max-3xl:[&_tr]:h-auto @max-3xl:[--cell-hover:transparent] @max-3xl:[&_tbody_tr]:rounded-lg @max-3xl:[&_tbody_tr:hover]:bg-row-hover @max-3xl:[&_tr]:flex-wrap @max-3xl:[&_tr]:items-center">
      <caption className="sr-only">{caption}</caption>
      <Table.Thead className="@max-3xl:sr-only">
        <Table.Tr>
          {columns.map((c) => (
            <Table.Th
              key={c.id}
              className={cn(budgetHead, c.width, c.align === "right" && "text-right")}
            >
              {c.header}
            </Table.Th>
          ))}
        </Table.Tr>
      </Table.Thead>
      <Table.Tbody>
        {groups.map((g) => {
          const expanded = open.has(g.id);
          return [
            <Table.Tr key={g.id} className="has-aria-expanded:bg-muted">
              <Table.Td colSpan={columns.length - (hasActions ? 2 : 1)} className="px-2 @max-3xl:flex-1">
                <UnstyledButton
                  data-card-action
                  aria-expanded={expanded}
                  aria-label={`${expanded ? collapseLabel : expandLabel}: ${typeof g.label === "string" ? g.label : g.id}`}
                  onClick={() => toggle(g.id)}
                  className="inline-flex w-full items-center gap-2 rounded-sm px-1 py-2 text-body whitespace-normal hover:text-primary"
                >
                  <ChevronRight data-chevron className={cn("size-4 shrink-0 text-primary", expanded && "rotate-90")} aria-hidden />
                  <span className="font-medium">{g.label}</span>
                </UnstyledButton>
              </Table.Td>
              <Table.Td className="px-3 text-right text-body font-semibold tabular-nums">{g.total}</Table.Td>
              {hasActions && <Table.Td className="@max-3xl:hidden" />}
            </Table.Tr>,
            ...(expanded
              ? g.rows.map((row) => (
                  <Table.Tr key={getRowId(row)} data-fold className="@max-3xl:py-2">
                    {columns.map((c) => (
                      <Table.Td
                        key={c.id}
                        className={cn("px-3 text-sm whitespace-normal first:min-w-44 first:pl-9 @max-3xl:flex @max-3xl:w-full @max-3xl:justify-between @max-3xl:gap-3 @max-3xl:px-3 @max-3xl:py-1 @max-3xl:text-right @max-3xl:first:font-semibold", c.align === "right" && "text-right tabular-nums")}
                      >
                        <span className="text-left text-caption font-normal text-muted-foreground @3xl:hidden">{c.header}</span>
                        {c.cell(row)}
                      </Table.Td>
                    ))}
                  </Table.Tr>
                ))
              : []),
          ];
        })}
      </Table.Tbody>
    </TableFrame>
  );
}
