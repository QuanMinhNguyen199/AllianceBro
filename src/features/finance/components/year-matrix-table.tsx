"use client";

import type { ReactNode } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Table } from "@mantine/core";
import { TableFrame } from "@/components/shared/data-table/table-frame";
import { formatNumber } from "@/lib/formatters";
import { budgetHead } from "./budget-section";
import { noOrphan } from "@/lib/no-orphan";
import { cn } from "@/lib/utils";

export interface YearMatrixRow {
  id: string;
  label: ReactNode;
  amounts: number[];
  total: number;
}

interface YearMatrixTableProps {
  caption: string;
  firstHeader: string;
  years: number[];
  rows: YearMatrixRow[];
  // Omit to hide the Total row.
  totals?: number[];
  grandTotal?: number;
  empty: ReactNode;
  // Highlights one fiscal year column, e.g. the selected year.
  highlightYear?: number;
}

export function YearMatrixTable({ caption, firstHeader, years, rows, totals, grandTotal, empty, highlightYear }: YearMatrixTableProps) {
  const t = useTranslations("finance.budget");
  const locale = useLocale();
  // Zero cells are shown as a dash, like the Canvas app.
  const cell = (value: number) => (value === 0 ? "-" : formatNumber(value, locale));
  const pinned = "sticky left-0 z-10 w-32 min-w-32 max-w-32 whitespace-normal px-3 sm:w-48 sm:min-w-48 sm:max-w-48";
  const yearClass = (year: number) => cn("px-3 text-right tabular-nums", year === highlightYear && "bg-selected");

  if (rows.length === 0) return <>{empty}</>;

  return (
    <div className="overflow-hidden border-b">
      <TableFrame>
        <caption className="sr-only">{caption}</caption>
        <Table.Thead>
          <Table.Tr className="hover:bg-transparent">
            <Table.Th className={cn(budgetHead, pinned, "bg-card")}>
              {noOrphan(firstHeader)}
            </Table.Th>
            {years.map((y) => (
              <Table.Th key={y} className={cn(budgetHead, yearClass(y), y === highlightYear && "font-semibold text-primary")}>
                {t("fy", { year: y })}
              </Table.Th>
            ))}
            <Table.Th className={cn(budgetHead, "text-right")}>{t("total")}</Table.Th>
          </Table.Tr>
        </Table.Thead>
        <Table.Tbody>
          {rows.map((r) => (
            <Table.Tr key={r.id} className="hover:bg-row-hover">
              <Table.Td className={cn(pinned, "bg-card text-body")}>{r.label}</Table.Td>
              {r.amounts.map((a, i) => (
                <Table.Td key={years[i]} className={cn(yearClass(years[i]), "text-body")}>
                  {cell(a)}
                </Table.Td>
              ))}
              <Table.Td className="px-3 text-right text-body font-medium tabular-nums">{cell(r.total)}</Table.Td>
            </Table.Tr>
          ))}
        </Table.Tbody>
        {totals && (
          <Table.Tfoot>
            <Table.Tr className="hover:bg-transparent">
              <Table.Td className={cn(pinned, "bg-muted text-body font-semibold")}>{t("total")}</Table.Td>
              {totals.map((a, i) => (
                <Table.Td key={years[i]} className={cn(yearClass(years[i]), "text-body font-semibold")}>
                  {cell(a)}
                </Table.Td>
              ))}
              <Table.Td className="px-3 text-right text-body font-semibold tabular-nums">{cell(grandTotal ?? 0)}</Table.Td>
            </Table.Tr>
          </Table.Tfoot>
        )}
      </TableFrame>
    </div>
  );
}
