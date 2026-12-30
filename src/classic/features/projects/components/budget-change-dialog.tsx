"use client";

import { useId, useState } from "react";
import { useLocale, useTranslations } from "@/classic/i18n";
import { Button } from "@/classic/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/classic/components/ui/dialog";
import { Input } from "@/classic/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/classic/components/ui/select";
import { Textarea } from "@/classic/components/ui/textarea";
import { formatMoney } from "@/lib/formatters";
import { validateBudgetChange, type BudgetChangeError, type BudgetChangeInput } from "@/features/projects/budget-change";

const NO_FROM = "none";

interface BudgetChangeDialogProps {
  code: string;
  budget: number;
  issueKey: string | null;
  // other running projects that can give budget
  donors: { code: string; name: string }[];
  // returns false when nothing was saved
  onSubmit: (input: BudgetChangeInput) => boolean;
  onClose: () => void;
}

export function BudgetChangeDialog({ code, budget, issueKey, donors, onSubmit, onClose }: BudgetChangeDialogProps) {
  const t = useTranslations("projects.budgetChange");
  const locale = useLocale();
  const money = (v: number) => formatMoney(v, "EUR", locale);
  const ids = { amount: useId(), reason: useId(), from: useId() };
  const [amount, setAmount] = useState("");
  const [reason, setReason] = useState("");
  const [fromCode, setFromCode] = useState<string | null>(null);
  const [error, setError] = useState<BudgetChangeError | "failed" | null>(null);
  const value = Number(amount);

  function submit() {
    const input: BudgetChangeInput = { amount: value, reason: reason.trim(), issueKey, fromCode };
    const invalid = validateBudgetChange(input, code);
    if (invalid) return setError(invalid);
    if (!onSubmit(input)) setError("failed");
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{t("title", { code })}</DialogTitle>
          <DialogDescription>
            {t("hint", { budget: money(budget) })}
            {issueKey && ` ${t("fromIssue", { key: issueKey })}`}
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-1.5">
          <label htmlFor={ids.amount} className="text-body font-medium">
            {t("fieldAmount")}
            <span className="text-danger"> *</span>
            <span className="ml-1 font-normal text-ink-secondary">{t("amountHint")}</span>
          </label>
          <Input id={ids.amount} type="number" step={1000} value={amount} onChange={(e) => setAmount(e.target.value)} aria-invalid={error === "amount"} className="h-control max-w-48 tabular-nums" />
          {Number.isFinite(value) && value !== 0 && <p className="text-caption text-ink-secondary">{t("after", { after: money(budget + value) })}</p>}
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor={ids.reason} className="text-body font-medium">
            {t("fieldReason")}
            <span className="text-danger"> *</span>
          </label>
          <Textarea id={ids.reason} rows={3} value={reason} placeholder={t("reasonPlaceholder")} onChange={(e) => setReason(e.target.value)} aria-invalid={error === "reason"} />
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor={ids.from} className="text-body font-medium">
            {t("fieldFrom")}
          </label>
          <Select value={fromCode ?? NO_FROM} onValueChange={(v) => setFromCode(v === NO_FROM ? null : v)}>
            <SelectTrigger id={ids.from} className="h-control w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={NO_FROM}>{t("noFrom")}</SelectItem>
              {donors.map((d) => (
                <SelectItem key={d.code} value={d.code}>
                  {d.code} {d.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {error && (
          <p role="alert" className="text-body text-danger">
            {error === "failed" ? t("failed") : t(`error.${error}`)}
          </p>
        )}
        <div className="flex flex-wrap gap-2">
          <Button onClick={submit}>{t("submit")}</Button>
          <Button variant="ghost" onClick={onClose}>
            {t("cancel")}
          </Button>
        </div>
        <p className="text-caption text-muted-foreground">{t("demoNote")}</p>
      </DialogContent>
    </Dialog>
  );
}
