"use client";

import type { ReactNode } from "react";
import { useTranslations } from "@/classic/i18n";
import { Eraser } from "lucide-react";
import { Select, SelectContent, SelectGroup, SelectItem, SelectSeparator, SelectTrigger, SelectValue } from "@/classic/components/ui/select";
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
  return (
    <Select name={name} value={value} disabled={!options.length && !value}
      onValueChange={next => onValueChange(next === clearKey ? "" : next)}>
      <SelectTrigger id={id} aria-label={ariaLabel} aria-required={required}
        className={cn("w-full min-w-0 cursor-pointer gap-2 bg-muted px-3 shadow-none hover:border-primary/40 data-[size=default]:h-control data-[state=open]:border-ring data-[state=open]:ring-3 data-[state=open]:ring-ring/20 [&_[data-slot=select-value]]:min-w-0 [&_[data-slot=select-value]]:truncate", className)}>
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent position="popper" align="start" collisionPadding={10} sideOffset={2}
        className="z-[60] max-h-[min(20rem,var(--radix-select-content-available-height))] w-(--radix-select-trigger-width) min-w-0 rounded-xl shadow-lg">
        <SelectGroup className="p-1.5">
          {options.map(option => {
            const item = typeof option === "string" ? { label: option, value: option } : option;
            return (
              <SelectItem key={item.value} value={item.value} textValue={item.label}
                className="min-h-9 cursor-pointer rounded-lg py-2 pr-9 pl-2.5 data-[state=checked]:bg-accent data-[state=checked]:font-medium data-[state=checked]:text-primary">
                {item.icon}
                <span className="min-w-0 wrap-anywhere">{item.label}</span>
              </SelectItem>
            );
          })}
          {clearable && value && (
            <>
              <SelectSeparator className="mx-0 my-1" />
              <SelectItem value={clearKey} className="min-h-9 cursor-pointer rounded-lg pl-2.5 text-muted-foreground">
                <Eraser aria-hidden />{clearLabel ?? t("clearSelection")}
              </SelectItem>
            </>
          )}
        </SelectGroup>
      </SelectContent>
    </Select>
  );
}
