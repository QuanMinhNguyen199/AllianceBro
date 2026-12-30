"use client";

import { useLayoutEffect, useRef, useState, type KeyboardEvent } from "react";
import { useLocale, useTranslations } from "next-intl";
import { CalendarCheck, ChevronDown, ChevronLeft, ChevronRight, Eraser } from "lucide-react";
import { Button, UnstyledButton } from "@mantine/core";
import { IconAction } from "@/components/shared/interaction/icon-action";
import { cn } from "@/lib/utils";
import { addDays, addMonths, calendarDays, monthKey, type CalendarView, type PickerMode } from "./calendar-dates";

interface Props {
  mode: PickerMode;
  value: string;
  today: string;
  onSelect: (value: string) => void;
}

export function Calendar({ mode, value, today, onSelect }: Props) {
  const t = useTranslations("shared.calendar");
  const locale = useLocale();
  const [view, setView] = useState<CalendarView>(mode);
  const [cursor, setCursor] = useState(value ? value + (mode === "month" ? "-01" : "") : today);
  const grid = useRef<HTMLDivElement>(null);
  const focusGrid = useRef(false);
  const [year, month] = cursor.split("-").map(Number);
  const days = view === "date";
  const months = view === "month";
  const span = days ? 1 : months ? 12 : 144;
  const [baseYear] = useState(year - 5);
  const firstYear = Math.max(1, Math.min(9988, baseYear + Math.floor((year - baseYear) / 12) * 12));
  const longDate = new Intl.DateTimeFormat(locale === "vi" ? "vi-VN" : "en-US", { dateStyle: "full", timeZone: "UTC" });
  const englishMonth = new Intl.DateTimeFormat("en-US", { month: days ? "long" : "short", timeZone: "UTC" });
  const monthName = (m: number) => locale === "vi" ? t("month", { month: m }) : englishMonth.format(Date.UTC(2020, m - 1));
  const heading = days ? monthName(month) + (locale === "vi" ? ", " : " ") + year : months ? String(year) : firstYear + " – " + (firstYear + 11);
  const cells = days ? calendarDays(cursor) : Array.from({ length: 12 }, (_, i) =>
    months ? monthKey(year, i + 1) : String(firstYear + i).padStart(4, "0"));
  const period = (value: string) => value.slice(0, days ? 10 : months ? 7 : 4);

  useLayoutEffect(() => {
    if (focusGrid.current) {
      grid.current?.querySelector<HTMLButtonElement>('[tabindex="0"]')?.focus({ preventScroll: true });
      focusGrid.current = false;
    }
  }, [view, cursor]);

  function move(next: string, nextView = view) {
    if (!next || (next === cursor && nextView === view)) return;
    focusGrid.current = true;
    setCursor(next);
    setView(nextView);
  }

  function pick(key: string) {
    if (view === mode) return onSelect(key);
    if (months) move(addMonths(cursor, Number(key.slice(5)) - month), "date");
    else move(addMonths(cursor, (Number(key) - year) * 12), "month");
  }

  function navigate(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    const columns = days ? 7 : 3;
    const delta: Record<string, number> = {
      ArrowLeft: -1, ArrowRight: 1, ArrowUp: -columns, ArrowDown: columns,
      Home: -(index % columns), End: columns - 1 - index % columns,
    };
    const key = event.key;
    if (key === "PageUp" || key === "PageDown") {
      event.preventDefault();
      move(addMonths(cursor, (key === "PageUp" ? -1 : 1) * (days && event.shiftKey ? 12 : span)));
    } else if (key in delta) {
      event.preventDefault();
      move(days ? addDays(cursor, delta[key]) : addMonths(cursor, delta[key] * (months ? 1 : 12)));
    }
  }

  return (
    <div className="p-3 text-sm tabular-nums">
      <div className="mb-2 flex items-center justify-between">
        <IconAction label={t("previous", { view })}
          disabled={!addMonths(cursor, -span)} onClick={() => setCursor(addMonths(cursor, -span))}>
          <ChevronLeft className="size-4" />
        </IconAction>
        <Button variant="subtle" color="gray" rightSection={<ChevronDown className="size-3.5 text-muted-foreground" />}
          onClick={() => move(cursor, days ? "month" : months ? "year" : "month")}>
          <span aria-live="polite">{heading}</span>
        </Button>
        <IconAction label={t("next", { view })}
          disabled={!addMonths(cursor, span)} onClick={() => setCursor(addMonths(cursor, span))}>
          <ChevronRight className="size-4" />
        </IconAction>
      </div>
      {days && (
        <div className="mb-1 grid grid-cols-7 text-center text-xs font-medium leading-8 text-muted-foreground">
          {t("weekdays").split(" ").map(day => <span key={day}>{day}</span>)}
        </div>
      )}
      <div ref={grid} role="group" aria-label={heading} className={cn("grid", days ? "grid-cols-7 gap-y-0.5" : "grid-cols-3 gap-2 py-2")}>
        {cells.map((key, i) => {
          if (!key) return <span key={i} />;
          const selected = key === period(value);
          const current = key === period(today);
          return (
            <UnstyledButton key={key} tabIndex={key === period(cursor) ? 0 : -1}
              data-autofocus={key === period(cursor) || undefined}
              aria-label={days ? longDate.format(new Date(key)) : undefined}
              aria-current={current ? "date" : undefined} aria-pressed={selected}
              onKeyDown={event => navigate(event, i)} onClick={() => pick(key)}
              className={cn("relative grid place-items-center rounded-lg text-sm font-medium",
                days ? "mx-auto aspect-square w-full max-w-9" : "h-12",
                selected ? "bg-primary text-primary-foreground" : "hover:bg-accent hover:text-primary",
                !selected && days && key.slice(0, 7) !== cursor.slice(0, 7) && "text-muted-foreground/65",
                current && !selected && "bg-accent text-primary")}>
              {days ? Number(key.slice(-2)) : months ? monthName(i + 1) : key}
              {current && <span aria-hidden className="absolute bottom-1 size-1 rounded-full bg-current" />}
            </UnstyledButton>
          );
        })}
      </div>
      <div className="mt-3 flex items-center justify-between border-t pt-2">
        <Button variant="subtle" color="gray" leftSection={<Eraser />} disabled={!value} onClick={() => onSelect("")}>{t("clear")}</Button>
        <Button variant="subtle" leftSection={<CalendarCheck />} onClick={() => onSelect(mode === "date" ? today : today.slice(0, 7))}>
          {t(mode === "date" ? "today" : "thisMonth")}
        </Button>
      </div>
    </div>
  );
}
