"use client";

import { useId, useRef, useState, type ComponentProps } from "react";
import { useLocale, useTranslations } from "@/classic/i18n";
import { CalendarDays } from "lucide-react";
import { Popover } from "radix-ui";
import { Input } from "@/classic/components/ui/input";
import { cn } from "@/lib/utils";
import { Calendar } from "./calendar";
import { displayDate, parseDate, todayKey, type PickerMode } from "@/components/shared/forms/calendar-dates";

interface DatePickerProps extends Pick<ComponentProps<"input">,
  "id" | "name" | "disabled" | "required" | "aria-invalid" | "aria-describedby" | "aria-label" | "aria-labelledby"> {
  value: string;
  onValueChange: (value: string) => void;
  mode?: PickerMode;
  className?: string;
}

// Values use YYYY-MM-DD or YYYY-MM. Only the visible text is localized.
export function DatePicker({ value, onValueChange, mode = "date", className, name, ...props }: DatePickerProps) {
  const locale = useLocale();
  const t = useTranslations("shared.calendar");
  const hint = t(mode === "date" ? "dateFormat" : "monthFormat");
  const title = t(mode === "date" ? "chooseDate" : "chooseMonth");
  const errorId = useId();
  const input = useRef<HTMLInputElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const focusCalendar = useRef(false);
  const anchor = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<string>();
  const [blurred, setBlurred] = useState(false);
  const invalid = !!draft && !parseDate(draft, mode, locale);
  const showError = blurred && invalid;

  function select(next: string) {
    input.current?.setCustomValidity("");
    setDraft(undefined);
    setBlurred(false);
    onValueChange(next);
    setOpen(false);
  }

  return (
    <Popover.Root open={open && !props.disabled} onOpenChange={setOpen}>
      <Popover.Anchor asChild>
        <div ref={anchor} className={cn("relative w-full min-w-0", className)}>
          {name && <input type="hidden" name={name} value={value} disabled={props.disabled} />}
          <Input {...props} ref={input} type="text" autoComplete="off" inputMode="numeric"
            placeholder={hint} value={draft ?? displayDate(value, locale)}
            aria-invalid={showError || props["aria-invalid"]}
            aria-describedby={showError ? errorId : props["aria-describedby"]}
            aria-haspopup="dialog" aria-expanded={open}
            className={cn("h-control pr-10 tabular-nums", open && "border-ring ring-3 ring-ring/25")}
            onClick={() => { focusCalendar.current = false; setOpen(true); }}
            onKeyDown={event => {
              if (event.key === "ArrowDown") {
                event.preventDefault();
                if (!open) { focusCalendar.current = true; setOpen(true); }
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
          <Popover.Trigger asChild>
            <button type="button" aria-label={title} disabled={props.disabled} onClick={() => { focusCalendar.current = true; }}
              className="absolute top-0 right-0 grid h-control w-10 place-items-center rounded-lg text-muted-foreground hover:text-primary focus-visible:outline-ring disabled:opacity-50 data-[state=open]:text-primary">
              <CalendarDays className="size-[1.125rem]" />
            </button>
          </Popover.Trigger>
          {showError && <p id={errorId} role="alert" className="mt-1 text-caption text-danger">{t("invalid", { format: hint })}</p>}
        </div>
      </Popover.Anchor>
      <Popover.Portal>
        <Popover.Content ref={panel} aria-label={title} align="start" sideOffset={6} collisionPadding={10}
          onCloseAutoFocus={event => {
            if (document.activeElement === input.current) event.preventDefault();
          }}
          onOpenAutoFocus={event => {
            event.preventDefault();
            if (focusCalendar.current || document.activeElement !== input.current) {
              panel.current?.querySelector<HTMLButtonElement>('[tabindex="0"]')?.focus({ preventScroll: true });
            }
          }}
          onInteractOutside={event => { if (anchor.current?.contains(event.target as Node)) event.preventDefault(); }}
          className="z-[60] max-h-[var(--radix-popover-content-available-height)] w-[19.5rem] max-w-[calc(100vw-1.25rem)] overflow-y-auto rounded-xl border bg-popover text-popover-foreground shadow-xl ring-1 ring-foreground/5 outline-none">
          <Calendar mode={mode} value={value} today={todayKey()} onSelect={select} />
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
