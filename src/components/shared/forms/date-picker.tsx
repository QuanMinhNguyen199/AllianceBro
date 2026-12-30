"use client";

import { useRef, useState, type ComponentProps } from "react";
import { useLocale, useTranslations } from "next-intl";
import { CalendarDays } from "lucide-react";
import { Popover, TextInput } from "@mantine/core";
import { IconAction } from "@/components/shared/interaction/icon-action";
import { cn } from "@/lib/utils";
import { Calendar } from "./calendar";
import { displayDate, parseDate, todayKey, type PickerMode } from "./calendar-dates";

interface DatePickerProps extends Pick<ComponentProps<"input">,
  "id" | "name" | "disabled" | "required" | "aria-invalid" | "aria-describedby" | "aria-label" | "aria-labelledby"> {
  value: string;
  onValueChange: (value: string) => void;
  mode?: PickerMode;
  className?: string;
}

// Values use YYYY-MM-DD or YYYY-MM. Only the visible text is localized.
export function DatePicker({ value, onValueChange, mode = "date", className, name, "aria-invalid": invalidProp, ...props }: DatePickerProps) {
  const locale = useLocale();
  const t = useTranslations("shared.calendar");
  const hint = t(mode === "date" ? "dateFormat" : "monthFormat");
  const title = t(mode === "date" ? "chooseDate" : "chooseMonth");
  const input = useRef<HTMLInputElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  // Opened from the button or with the arrow key, focus moves into the calendar; opened by a click on the text it stays there.
  const [focusCalendar, setFocusCalendar] = useState(false);
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<string>();
  const [blurred, setBlurred] = useState(false);
  const invalid = !!draft && !parseDate(draft, mode, locale);
  const showError = blurred && invalid;

  function show(focus: boolean) {
    setFocusCalendar(focus);
    setOpen(true);
  }
  function select(next: string) {
    input.current?.setCustomValidity("");
    setDraft(undefined);
    setBlurred(false);
    onValueChange(next);
    setOpen(false);
    input.current?.focus();
  }

  return (
    <Popover opened={open && !props.disabled} onChange={setOpen} position="bottom-start" radius="lg" trapFocus={focusCalendar} withRoles={false}>
      <Popover.Target>
        <div className={cn("w-full min-w-0", className)}>
          {name && <input type="hidden" name={name} value={value} disabled={props.disabled} />}
          <TextInput {...props} ref={input} type="text" autoComplete="off" inputMode="numeric"
            placeholder={hint} value={draft ?? displayDate(value, locale)}
            error={showError ? t("invalid", { format: hint }) : !!invalidProp}
            aria-haspopup="dialog" aria-expanded={open} data-mantine-stop-propagation={open || undefined}
            classNames={{ input: "tabular-nums" }}
            rightSection={
              <IconAction label={title} disabled={props.disabled} onClick={() => open ? setOpen(false) : show(true)}>
                <CalendarDays className="size-[1.125rem]" />
              </IconAction>
            }
            onClick={() => show(false)}
            onKeyDown={event => {
              if (event.key === "ArrowDown") {
                event.preventDefault();
                if (!open) show(true);
                else panel.current?.querySelector<HTMLButtonElement>('[tabindex="0"]')?.focus();
              }
              if (event.key === "Escape" && open) { event.stopPropagation(); setOpen(false); }
            }}
            onChange={event => {
              const text = event.target.value;
              const next = parseDate(text, mode, locale);
              event.target.setCustomValidity(text && !next ? t("invalid", { format: hint }) : "");
              setOpen(false);
              setBlurred(false);
              setDraft(text);
              if (next !== value) onValueChange(next);
            }}
            onBlur={() => {
              setBlurred(true);
              if (!invalid) setDraft(undefined);
            }} />
        </div>
      </Popover.Target>
      <Popover.Dropdown ref={panel} role="dialog" aria-label={title} className="w-[19.5rem] max-w-[calc(100vw-1.25rem)] p-0"
        onKeyDown={event => { if (event.key === "Escape") { setOpen(false); input.current?.focus(); } }}>
        <Calendar mode={mode} value={value} today={todayKey()} onSelect={select} />
      </Popover.Dropdown>
    </Popover>
  );
}
