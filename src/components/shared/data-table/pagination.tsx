"use client";

import { Pagination as MantinePagination } from "@mantine/core";
import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, Ellipsis } from "lucide-react";
import { formatNumber } from "@/lib/formatters";
import { useLocale, useTranslations } from "next-intl";
import { cn } from "@/lib/utils";
import { getPageCount, getPageRange } from "./pagination-range";

interface PaginationProps {
  page: number;
  pageSize: number;
  total: number;
  onPageChange: (page: number) => void;
  className?: string;
}

export function Pagination({ page, pageSize, total, onPageChange, className }: PaginationProps) {
  const t = useTranslations("shared");
  const locale = useLocale();
  const pageCount = getPageCount(total, pageSize);
  const current = Math.max(1, Math.min(page, pageCount));
  const from = total === 0 ? 0 : (current - 1) * pageSize + 1;
  const to = Math.min(current * pageSize, total);

  return (
    <nav aria-label={t("pagination")} className={cn("@container flex flex-wrap items-center justify-end gap-2 py-4", className)}>
      <span aria-live="polite">
        {t("range", {
          from: formatNumber(from, locale),
          to: formatNumber(to, locale),
          total: formatNumber(total, locale),
        })}
      </span>
      <MantinePagination.Root
        total={pageCount}
        value={current}
        onChange={onPageChange}
        radius="sm"
        className="flex flex-wrap items-center justify-end gap-1 @min-[26rem]:gap-1.5"
        classNames={{ control: "size-auto h-6 min-w-6 px-1 text-sm tabular-nums @min-[26rem]:h-8 @min-[26rem]:min-w-8 @min-[26rem]:px-1.5 [&_svg]:size-4" }}
      >
        <MantinePagination.Previous icon={ChevronLeft} aria-label={t("previousPage")} />
        {getPageRange(current, pageCount).map((item) =>
          typeof item !== "number" ? (
            <MantinePagination.Control
              key={item.direction}
              withPadding={false}
              className="group border-transparent text-muted-foreground hover:text-primary"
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
            </MantinePagination.Control>
          ) : (
            <MantinePagination.Control
              key={item}
              active={item === current}
              aria-current={item === current ? "page" : undefined}
              aria-label={t("page", { page: item })}
              onClick={() => { if (item !== current) onPageChange(item); }}
            >
              {item}
            </MantinePagination.Control>
          ),
        )}
        <MantinePagination.Next icon={ChevronRight} aria-label={t("nextPage")} />
      </MantinePagination.Root>
    </nav>
  );
}
