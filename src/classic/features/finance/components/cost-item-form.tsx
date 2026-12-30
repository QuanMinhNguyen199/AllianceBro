"use client";

import { useId, useState, type ReactNode } from "react";
import { useTranslations } from "@/classic/i18n";
import { Button } from "@/classic/components/ui/button";
import { DatePicker } from "@/classic/components/shared/forms/date-picker";
import { Input } from "@/classic/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/classic/components/ui/select";
import { cn } from "@/lib/utils";
import { costGroups, isRecurringGroup, validateCostItem, type CostItemError, type CostItemInput } from "@/features/finance/budget-changes";
import type { CostGroup, CostType, ItClassification } from "@/features/finance/budget-types";

const TYPE_OF: Record<CostGroup, CostType> = {
  PROJECT_COST: "ONE_TIME",
  INFRASTRUCTURE: "RECURRING",
  LICENSE: "RECURRING",
  MAINTENANCE: "RECURRING",
  SUPPORT: "RECURRING",
  CAPEX: "LONG_TERM",
  DEPRECIATION: "RECURRING",
};

interface CostItemFormProps {
  // the item being edited, or undefined to add one
  initial?: { id: string } & CostItemInput;
  defaultMonth: string;
  lastFiscalYear: number;
  // returns false when saving failed
  onSave: (input: CostItemInput, id?: string) => boolean;
  onCancel: () => void;
}

export function CostItemForm({ initial, defaultMonth, lastFiscalYear, onSave, onCancel }: CostItemFormProps) {
  const t = useTranslations("finance.budget");
  const ids = { name: useId(), group: useId(), itClass: useId(), amount: useId(), month: useId(), years: useId() };
  const [input, setInput] = useState<CostItemInput>(
    initial ?? { name: "", group: "PROJECT_COST", itClassification: "IT", amount: null, monthIncurred: defaultMonth, years: null },
  );
  const [error, setError] = useState<CostItemError | "saveFailed" | null>(null);
  const set = <K extends keyof CostItemInput>(key: K, value: CostItemInput[K]) => setInput((i) => ({ ...i, [key]: value }));

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const normalized = { ...input, name: input.name.trim(), years: input.group === "DEPRECIATION" ? (input.years ?? 3) : null };
    const invalid = validateCostItem(normalized);
    if (invalid) return setError(invalid);
    if (!onSave(normalized, initial?.id)) setError("saveFailed");
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-3 rounded-lg border border-border bg-card p-4" noValidate>
      <h3 className="text-card-title font-semibold">{initial ? t("bc.edit.formEdit", { name: initial.name }) : t("bc.edit.formAdd")}</h3>
      <div className="grid gap-3 md:grid-cols-3">
        <Field id={ids.name} label={t("bc.edit.fieldName")} required className="md:col-span-2">
          <Input id={ids.name} value={input.name} onChange={(e) => set("name", e.target.value)} aria-invalid={error === "enterName"} className="h-control" />
        </Field>
        <Field id={ids.group} label={t("bc.edit.fieldGroup")} required>
          <Select value={input.group} onValueChange={(v) => set("group", v as CostGroup)}>
            <SelectTrigger id={ids.group} className="h-control w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {costGroups.map((g) => (
                <SelectItem key={g} value={g}>
                  {t(`groups.${g}`)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <Field label={t("bc.edit.fieldType")}>
          <p className="flex h-control items-center rounded-md border border-border bg-muted px-3 text-body text-ink-secondary">{t(`types.${TYPE_OF[input.group]}`)}</p>
        </Field>
        <Field id={ids.itClass} label={t("bc.edit.fieldItClass")}>
          <Select value={input.itClassification} onValueChange={(v) => set("itClassification", v as ItClassification)}>
            <SelectTrigger id={ids.itClass} className="h-control w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="IT">{t("itClass.IT")}</SelectItem>
              <SelectItem value="NON_IT">{t("itClass.NON_IT")}</SelectItem>
            </SelectContent>
          </Select>
        </Field>
        <Field id={ids.amount} label={t(isRecurringGroup(input.group) ? "bc.edit.fieldAmountYear" : "bc.edit.fieldAmount")} required>
          <Input
            id={ids.amount}
            type="number"
            inputMode="decimal"
            min={0}
            value={input.amount ?? ""}
            onChange={(e) => set("amount", e.target.value === "" ? null : Number(e.target.value))}
            aria-invalid={error === "enterAmount"}
            className="h-control tabular-nums"
          />
        </Field>
        <Field id={ids.month} label={t("bc.edit.fieldMonth")} required>
          <DatePicker
            id={ids.month}
            mode="month"
            value={input.monthIncurred}
            onValueChange={value => set("monthIncurred", value)}
            aria-invalid={error === "chooseMonth"}
          />
        </Field>
        {input.group === "DEPRECIATION" && (
          <Field id={ids.years} label={t("bc.edit.fieldYears")} required>
            <Input
              id={ids.years}
              type="number"
              min={1}
              max={10}
              step={1}
              value={input.years ?? 3}
              onChange={(e) => set("years", e.target.value === "" ? null : Number(e.target.value))}
              aria-invalid={error === "depreciationYears"}
              className="h-control tabular-nums"
            />
          </Field>
        )}
      </div>
      <p className="text-caption text-ink-secondary">{t("bc.edit.formHint", { to: lastFiscalYear })}</p>
      {error && (
        <p role="alert" className="text-body text-danger">
          {error === "saveFailed" ? t("bc.edit.saveFailed") : t(`bc.edit.error.${error}`)}
        </p>
      )}
      <div className="flex gap-2">
        <Button type="submit">{t(initial ? "bc.edit.saveEdit" : "bc.edit.saveAdd")}</Button>
        <Button type="button" variant="ghost" onClick={onCancel}>
          {t("bc.edit.cancel")}
        </Button>
      </div>
    </form>
  );
}

function Field({ id, label, required = false, className, children }: { id?: string; label: string; required?: boolean; className?: string; children: ReactNode }) {
  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <label htmlFor={id} className="text-body font-medium">
        {label}
        {required && <span className="text-danger"> *</span>}
      </label>
      {children}
    </div>
  );
}
