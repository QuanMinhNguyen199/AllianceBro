"use client";

import { useLocale, useTranslations } from "next-intl";
import { formatMoney, formatNumber, formatPercent } from "@/lib/formatters";
import { cn } from "@/lib/utils";

const compact = (value: number, locale: "vi" | "en") =>
  value >= 1_000_000 ? `${formatNumber(value / 1_000_000, locale, 2)}M`
    : value >= 1000 ? `${formatNumber(value / 1000, locale)}k` : formatNumber(value, locale);

interface AnnualForecastChartProps {
  data: { fiscalYear: number; amount: number }[];
  selectedYear: number;
}

export function AnnualForecastChart({ data, selectedYear }: AnnualForecastChartProps) {
  const t = useTranslations("finance.budget");
  const locale = useLocale();
  const max = Math.max(1, ...data.map(d => d.amount));

  return (
    <figure className="@container flex flex-1 flex-col justify-center gap-4">
      <ul className="flex flex-col gap-2 @lg:h-48 @lg:flex-row @lg:items-end @lg:gap-1">
        {data.map(({ fiscalYear, amount }) => {
          const active = fiscalYear === selectedYear;
          const year = t("fy", { year: fiscalYear });
          const description = year + " · " + formatMoney(amount, "EUR", locale);
          return (
            <li key={fiscalYear} aria-label={description} title={description}
              className="flex min-w-0 flex-1 items-center gap-2 text-caption tabular-nums @lg:h-full @lg:flex-col-reverse">
              <span className={active ? "font-semibold text-primary" : "text-ink-secondary"}>{year}</span>
              <div className="relative h-3 w-full flex-1 @lg:mt-5 @lg:h-auto @lg:max-w-11"
                style={{ "--amount": `${100 * amount / max}%` } as React.CSSProperties}>
                <div
                  className={cn(
                    "absolute bottom-0 h-full w-[var(--amount)] rounded-r-sm @lg:h-[var(--amount)] @lg:w-full @lg:rounded-t-sm @lg:rounded-br-none",
                    active ? "bg-primary" : "bg-primary/30",
                  )}
                />
                <span className={cn("absolute bottom-[var(--amount)] left-1/2 mb-1 hidden -translate-x-1/2 @lg:block", active && "font-semibold text-primary")}>{compact(amount, locale)}</span>
              </div>
              <span className={cn("text-ink-secondary @lg:hidden", active && "font-semibold text-primary")}>{compact(amount, locale)}</span>
            </li>
          );
        })}
      </ul>
      <figcaption className="flex flex-wrap justify-center gap-4 text-caption text-ink-secondary">
        <span className="inline-flex items-center gap-1.5">
          <span className="size-2.5 rounded-sm bg-primary" aria-hidden />
          {t("report.chartSelected", { year: selectedYear })}
        </span>
        {data.length > 1 && (
          <span className="inline-flex items-center gap-1.5">
            <span className="size-2.5 rounded-sm bg-primary/30" aria-hidden />
            {t("report.chartFuture")}
          </span>
        )}
      </figcaption>
    </figure>
  );
}

interface CompositionSlice {
  label: string;
  amount: number;
  share: number;
  className: string;
}

export function CompositionChart({ slices, total }: { slices: CompositionSlice[]; total: number }) {
  const locale = useLocale();
  const t = useTranslations("finance.budget");
  return (
    <figure className="@container flex flex-1 items-center justify-center">
      <div className="flex w-full flex-col items-center gap-5 @min-[22rem]:flex-row">
        <div className="relative grid size-36 shrink-0 place-items-center @lg:size-44">
          <svg aria-hidden viewBox="0 0 100 100" className="absolute inset-0 -rotate-90 fill-none" strokeWidth="10">
            <circle cx="50" cy="50" r="44" className="stroke-muted" />
            {slices.map((slice, i) => {
              const offset = slices.slice(0, i).reduce((sum, s) => sum + s.share, 0);
              return slice.share > 0 && (
                <circle key={slice.label} cx="50" cy="50" r="44" pathLength="100" stroke="currentColor"
                  strokeDasharray={`${slice.share * 100} 100`} strokeDashoffset={-offset * 100} className={slice.className} />
              );
            })}
          </svg>
          <div className="text-center tabular-nums">
            <span className="block text-caption text-muted-foreground">{t("total")} (EUR)</span>
            <strong className="text-card-title font-semibold">{formatNumber(total, locale)}</strong>
          </div>
        </div>
        <ul className="w-full min-w-0 divide-y text-sm">
          {slices.map(s => (
            <li key={s.label} className="grid grid-cols-[1fr_auto_3.5rem] items-center gap-x-4 py-1.5 whitespace-nowrap first:pt-0 last:pb-0">
              <span className="inline-flex items-center gap-2">
                <span className={cn("size-2.5 shrink-0 rounded-sm bg-current", s.className)} aria-hidden />
                {s.label}
              </span>
              <span className="text-right text-muted-foreground tabular-nums">{formatMoney(s.amount, "EUR", locale)}</span>
              <span className="text-right font-semibold tabular-nums">{formatPercent(s.share, "ratio", locale)}</span>
            </li>
          ))}
        </ul>
      </div>
    </figure>
  );
}
