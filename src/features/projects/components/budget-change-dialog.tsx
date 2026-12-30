"use client";

import { useId, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Button, Select, TextInput, Textarea } from "@mantine/core";
import { AppDialog } from "@/components/shared/overlays/app-dialog";
import { formatMoney } from "@/lib/formatters";
import { validateBudgetChange, type BudgetChangeError, type BudgetChangeInput } from "../budget-change";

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
    <AppDialog
      onClose={onClose}
      size="32rem"
      title={t("title", { code })}
      description={<>{t("hint", { budget: money(budget) })}
            {issueKey && ` ${t("fromIssue", { key: issueKey })}`}</>}
    >

      <div className="flex flex-col gap-1.5">
        <label htmlFor={ids.amount} className="text-body font-medium">
          {t("fieldAmount")}
          <span className="text-danger"> *</span>
        </label>
        <TextInput
          id={ids.amount}
          type="number"
          step={1000}
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          error={error === "amount"}
          className="max-w-48"
          classNames={{ input: "tabular-nums" }}
        />
        {Number.isFinite(value) && value !== 0 && <p className="text-sm text-ink-secondary">{t("after", { after: money(budget + value) })}</p>}
      </div>
      <div className="flex flex-col gap-1.5">
        <label htmlFor={ids.reason} className="text-body font-medium">
          {t("fieldReason")}
          <span className="text-danger"> *</span>
        </label>
        <Textarea id={ids.reason} rows={3} value={reason} onChange={(e) => setReason(e.target.value)} error={error === "reason"} />
      </div>
      <div className="flex flex-col gap-1.5">
        <label htmlFor={ids.from} className="text-body font-medium">
          {t("fieldFrom")}
        </label>
        <Select
          id={ids.from}
          data={[
            { value: NO_FROM, label: t("noFrom") },
            ...donors.map(d => ({ value: d.code, label: `${d.code} ${d.name}` })),
          ]}
          value={fromCode ?? NO_FROM}
          onChange={v => v && setFromCode(v === NO_FROM ? null : v)}
        />
      </div>

      {error && (
        <p role="alert" className="text-body text-danger">
          {error === "failed" ? t("failed") : t(`error.${error}`)}
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        <Button onClick={submit}>{t("submit")}</Button>
        <Button variant="subtle" color="gray" onClick={onClose}>
          {t("cancel")}
        </Button>
      </div>
    </AppDialog>
  );
}
