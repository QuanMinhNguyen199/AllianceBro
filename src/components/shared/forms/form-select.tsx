"use client";

import type { ReactNode } from "react";
import { Select } from "@mantine/core";
import { useTranslations } from "next-intl";
import { Check, Eraser } from "lucide-react";
import { cn } from "@/lib/utils";

export type FormOption = string | { value: string; label: string; icon?: ReactNode };

interface Props {
  id?: string;
  name?: string;
  "aria-label"?: string;
  value: string;
  onValueChange: (value: string) => void;
  options: FormOption[];
  placeholder: string;
  required?: boolean;
  clearable?: boolean;
  clearLabel?: string;
  className?: string;
}

const clearKey = "__clear_selection__";

export function FormSelect({ id, name, value, onValueChange, options, placeholder, required,
  clearable, clearLabel, className, "aria-label": ariaLabel }: Props) {
  const t = useTranslations("shared");
  const items = options.map(option => typeof option === "string" ? { label: option, value: option } : option);
  const icons = new Map<string, ReactNode>(items.map(item => [item.value, "icon" in item ? item.icon : undefined]));
  const data = items.map(({ value, label }) => ({ value, label }));
  if (clearable && value) data.push({ value: clearKey, label: clearLabel ?? t("clearSelection") });
  icons.set(clearKey, <Eraser aria-hidden className="size-4" />);

  return (
    <Select id={id} name={name} aria-label={ariaLabel} aria-required={required} className={cn("w-full min-w-0", className)}
      data={data} value={value || null} placeholder={placeholder} disabled={!options.length && !value}
      leftSection={icons.get(value) || undefined}
      onChange={next => onValueChange(!next || next === clearKey ? "" : next)}
      renderOption={({ option, checked }) => (
        <span className={cn("flex min-w-0 flex-1 items-center gap-2", option.value === clearKey && "text-muted-foreground")}>
          {icons.get(option.value)}
          <span className="min-w-0 flex-1">{option.label}</span>
          {checked && <Check aria-hidden className="size-4 shrink-0" />}
        </span>
      )} />
  );
}
