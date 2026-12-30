"use client";

import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, Ellipsis } from "lucide-react";
import { formatNumber } from "@/lib/formatters";
import { useLocale, useTranslations } from "@/classic/i18n";
import { Button } from "@/classic/components/ui/button";
import { cn } from "@/lib/utils";
import { getPageCount, getPageRange } from "@/components/shared/data-table/pagination-range";

interface PaginationProps {
  page: number;
  pageSize: number;
  total: number;
  totalLabel?: string;
  onPageChange: (page: number) => void;
  className?: string;
}

export function Pagination({ page, pageSize, total, totalLabel, onPageChange, className }: PaginationProps) {
  const t = useTranslations("shared");
  const locale = useLocale();
  const pageCount = getPageCount(total, pageSize);
  const current = Math.max(1, Math.min(page, pageCount));
  const from = total === 0 ? 0 : (current - 1) * pageSize + 1;
  const to = Math.min(current * pageSize, total);
  const button = "size-6 @min-[26rem]:size-8 rounded-md shadow-none disabled:text-muted-foreground";

  return (
    <nav aria-label={t("pagination")} className={cn("@container flex flex-wrap items-center justify-end gap-2 py-4", className)}>
      <span aria-live="polite">
        {totalLabel ?? t("range", {
          from: formatNumber(from, locale),
          to: formatNumber(to, locale),
          total: formatNumber(total, locale),
        })}
      </span>
      <div className="flex flex-wrap items-center justify-end gap-1 @min-[26rem]:gap-1.5">
        <Button
          type="button"
          variant="outline"
          size="icon"
          className={button}
          aria-label={t("previousPage")}
          disabled={current === 1}
          onClick={() => onPageChange(current - 1)}
        >
          <ChevronLeft />
        </Button>
        {getPageRange(current, pageCount).map((item) =>
          typeof item !== "number" ? (
            <Button
              key={item.direction}
              type="button"
              variant="ghost"
              size="icon"
              className={cn(button, "group text-muted-foreground hover:text-primary")}
              aria-label={t("jumpToPage", { page: item.page })}
              title={t("jumpToPage", { page: item.page })}
              onClick={() => onPageChange(item.page)}
            >
              <Ellipsis className="group-hover:hidden group-focus-visible:hidden" />
              {item.direction === "back" ? (
                <ChevronsLeft className="hidden group-hover:block group-focus-visible:block" />
              ) : (
                <ChevronsRight className="hidden group-hover:block group-focus-visible:block" />
              )}
            </Button>
          ) : (
            <Button
              type="button"
              key={item}
              variant={item === current ? "default" : "outline"}
              size="icon"
              className={cn(button, "w-auto min-w-6 px-1 tabular-nums @min-[26rem]:w-auto @min-[26rem]:min-w-8 @min-[26rem]:px-1.5")}
              aria-current={item === current ? "page" : undefined}
              aria-label={t("page", { page: item })}
              onClick={() => { if (item !== current) onPageChange(item); }}
            >
              {item}
            </Button>
          ),
        )}
        <Button
          type="button"
          variant="outline"
          size="icon"
          className={button}
          aria-label={t("nextPage")}
          disabled={current === pageCount}
          onClick={() => onPageChange(current + 1)}
        >
          <ChevronRight />
        </Button>
      </div>
    </nav>
  );
}
