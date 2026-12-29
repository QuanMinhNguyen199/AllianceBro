import type { Locale } from "@/i18n/locale";

export type PickerMode = "date" | "month";
export type CalendarView = PickerMode | "year";

const pad = (n: number) => String(n).padStart(2, "0");
const yearText = (year: number) => String(year).padStart(4, "0");
export const monthKey = (year: number, month: number) => yearText(year) + "-" + pad(month);

export function todayKey() {
  return new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Asia/Ho_Chi_Minh", year: "numeric", month: "2-digit", day: "2-digit",
  }).format(new Date());
}

// Work with civil dates at UTC midnight so daylight saving never moves a calendar cell.
const utc = (iso: string) => new Date(iso + "T00:00:00Z");

export function displayDate(value: string, locale: Locale) {
  if (!value) return "";
  const [year, month, day] = value.split("-");
  if (!day) return month + "/" + year;
  return (locale === "vi" ? [day, month, year] : [month, day, year]).join("/");
}

export function parseDate(text: string, mode: PickerMode, locale: Locale) {
  const compact = mode === "date" ? /^(\d{2})(\d{2})(\d{4})$/ : /^(\d{2})(\d{4})$/;
  const parts = text.trim().match(compact)?.slice(1) ?? text.trim().split("/");
  if (parts.length !== (mode === "date" ? 3 : 2)) return "";
  const year = parts.pop()!;
  if (!/^\d{4}$/.test(year) || +year === 0 || parts.some(p => !/^\d{1,2}$/.test(p))) return "";
  if (locale === "vi") parts.reverse();
  const [month, day = "1"] = parts;
  const iso = year + "-" + pad(+month) + "-" + pad(+day);
  const date = utc(iso);
  if (!Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== iso) return "";
  return mode === "month" ? iso.slice(0, 7) : iso;
}

export function addDays(iso: string, days: number) {
  const date = utc(iso);
  date.setUTCDate(date.getUTCDate() + days);
  const year = date.getUTCFullYear();
  return year < 1 || year > 9999 ? "" : date.toISOString().slice(0, 10);
}

export function addMonths(iso: string, months: number) {
  const date = utc(iso);
  const day = date.getUTCDate();
  date.setUTCMonth(date.getUTCMonth() + months, 1);
  const year = date.getUTCFullYear();
  if (year < 1 || year > 9999) return "";
  const month = date.getUTCMonth();
  date.setUTCDate(day);
  if (date.getUTCMonth() !== month) date.setUTCDate(0);
  return date.toISOString().slice(0, 10);
}

export function calendarDays(iso: string) {
  const first = iso.slice(0, 7) + "-01";
  const offset = (utc(first).getUTCDay() + 6) % 7;
  return Array.from({ length: 42 }, (_, i) => addDays(first, i - offset));
}
