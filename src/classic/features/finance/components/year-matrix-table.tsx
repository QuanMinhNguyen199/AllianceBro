"use client";

import type { ReactNode } from "react";
import { useLocale, useTranslations } from "@/classic/i18n";
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from "@/classic/components/ui/table";
import { formatNumber } from "@/lib/formatters";
import { budgetHead } from "./budget-section";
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
    <div className="overflow-hidden rounded-t-lg border-b">
      <Table>
        <caption className="sr-only">{caption}</caption>
        <TableHeader className="bg-accent [&_tr]:border-0">
          <TableRow className="hover:bg-transparent">
            <TableHead className={cn(budgetHead, pinned, "bg-accent")}>
              {firstHeader}
            </TableHead>
            {years.map((y) => (
              <TableHead key={y} className={cn(budgetHead, yearClass(y), y === highlightYear && "bg-primary text-primary-foreground")}>
                {t("fy", { year: y })}
              </TableHead>
            ))}
            <TableHead className={cn(budgetHead, "text-right")}>{t("total")}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((r) => (
            <TableRow key={r.id} className="h-table-row hover:bg-row-hover">
              <TableCell className={cn(pinned, "bg-card text-body")}>{r.label}</TableCell>
              {r.amounts.map((a, i) => (
                <TableCell key={years[i]} className={cn(yearClass(years[i]), "text-body")}>
                  {cell(a)}
                </TableCell>
              ))}
              <TableCell className="px-3 text-right text-body font-medium tabular-nums">{cell(r.total)}</TableCell>
            </TableRow>
          ))}
        </TableBody>
        {totals && (
          <TableFooter>
            <TableRow className="hover:bg-transparent">
              <TableCell className={cn(pinned, "bg-muted text-body font-semibold")}>{t("total")}</TableCell>
              {totals.map((a, i) => (
                <TableCell key={years[i]} className={cn(yearClass(years[i]), "text-body font-semibold")}>
                  {cell(a)}
                </TableCell>
              ))}
              <TableCell className="px-3 text-right text-body font-semibold tabular-nums">{cell(grandTotal ?? 0)}</TableCell>
            </TableRow>
          </TableFooter>
        )}
      </Table>
    </div>
  );
}
