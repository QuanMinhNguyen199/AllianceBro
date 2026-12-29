// Display-only formatting of values computed by the API. Never compute business figures here.
// Components pass the current locale from next-intl's useLocale().

import type { Locale } from "@/i18n/locale";

export const EMPTY_VALUE = "—";

// Same time zone as src/i18n/request.ts so server and client render identical dates.
const TIME_ZONE = "Asia/Ho_Chi_Minh";

const INTL_LOCALE: Record<Locale, string> = { vi: "vi-VN", en: "en-US" };

type Numeric = number | string | null | undefined;

const toNumber = (value: Numeric): number | null => {
  if (value === null || value === undefined || value === "") return null;
  const n = typeof value === "number" ? value : Number(value);
  return Number.isFinite(n) ? n : null;
};

export function formatNumber(value: Numeric, locale: Locale, fractionDigits = 0): string {
  const n = toNumber(value);
  if (n === null) return EMPTY_VALUE;
  return new Intl.NumberFormat(INTL_LOCALE[locale], {
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits,
  }).format(n);
}

export function formatMoney(value: Numeric, currency: string, locale: Locale, fractionDigits = 0): string {
  const n = toNumber(value);
  if (n === null) return EMPTY_VALUE;
  return `${formatNumber(n, locale, fractionDigits)} ${currency}`;
}

// "ratio": 0.125 -> 12,5 %; "percent": 12.5 -> 12,5 %. Confirm the unit with the API contract.
export function formatPercent(value: Numeric, unit: "ratio" | "percent", locale: Locale, fractionDigits = 1): string {
  const n = toNumber(value);
  if (n === null) return EMPTY_VALUE;
  return `${formatNumber(unit === "ratio" ? n * 100 : n, locale, fractionDigits)} %`;
}

const toDate = (value: string | Date | null | undefined): Date | null => {
  if (!value) return null;
  const d = value instanceof Date ? value : new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
};

export function formatDate(value: string | Date | null | undefined, locale: Locale): string {
  const d = toDate(value);
  if (!d) return EMPTY_VALUE;
  return new Intl.DateTimeFormat(INTL_LOCALE[locale], {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    timeZone: TIME_ZONE,
  }).format(d);
}

export function formatMonthYear(value: string | Date | null | undefined, locale: Locale): string {
  const d = toDate(value);
  if (!d) return EMPTY_VALUE;
  // vi-VN renders month + year as "tháng 12, 2026"; compose "mm/yyyy" from the parts instead.
  const parts = new Intl.DateTimeFormat(INTL_LOCALE[locale], { month: "2-digit", year: "numeric", timeZone: TIME_ZONE }).formatToParts(d);
  const part = (type: Intl.DateTimeFormatPartTypes) => parts.find((p) => p.type === type)?.value ?? "";
  return `${part("month")}/${part("year")}`;
}

export function formatDateTime(value: string | Date | null | undefined, locale: Locale): string {
  const d = toDate(value);
  if (!d) return EMPTY_VALUE;
  return new Intl.DateTimeFormat(INTL_LOCALE[locale], {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: TIME_ZONE,
  }).format(d);
}
