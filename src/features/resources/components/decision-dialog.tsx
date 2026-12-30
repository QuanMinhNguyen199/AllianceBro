"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { TextInput } from "@mantine/core";
import { DecisionForm } from "@/components/shared/forms/decision-form";
import { AppDialog } from "@/components/shared/overlays/app-dialog";
import { formatDate, formatMoney, formatPercent } from "@/lib/formatters";
import { bookedCost, freeCapacity, validateDecision, type DecisionKind } from "../decisions";
import type { BookingRequest } from "../model";

interface DecisionDialogProps {
  request: BookingRequest;
  // returns false when nothing was saved
  onDecide: (kind: DecisionKind, allocation: number, reason: string) => boolean;
  onClose: () => void;
}

export function DecisionDialog({ request: r, onDecide, onClose }: DecisionDialogProps) {
  const t = useTranslations("resources.bookings.decision");
  const s = useTranslations("shared");
  const locale = useLocale();
  const pct = (v: number) => formatPercent(v, "percent", locale, 0);
  const money = (v: number) => formatMoney(v, "EUR", locale);
  const [allocation, setAllocation] = useState(r.allocation);
  const [result, setResult] = useState<DecisionKind>();
  const [reason, setReason] = useState("");
  const [failed, setFailed] = useState(false);
  const free = freeCapacity(r);
  const booked = result === "PARTIAL" ? free : allocation;
  const cost = bookedCost(r, booked);
  const after = r.peakLoad + booked;
  const canSplit = r.peakLoad + allocation > 100 && free > 0;
  const invalid = result && validateDecision(r, result, booked, reason);

  function missing() {
    if (!result) return s("chooseDecision");
    if (invalid) return t(`error.${invalid}`);
    if (result === "CONFIRM" && after > 100) return t("overCapacity", { after: pct(after) });
  }

  return (
    <AppDialog
      onClose={onClose}
      size="42rem"
      title={t("title", { person: r.person, project: r.projectCode })}
      description={t("summary", { role: r.role, asked: pct(r.allocation), from: formatDate(r.from, locale), to: formatDate(r.to, locale), peak: pct(r.peakLoad), free: pct(free) })}
    >
      <DecisionForm
        title={t("heading")}
        options={[
          { value: "CONFIRM", label: t("confirm", { allocation: pct(allocation) }) },
          ...(canSplit || result === "PARTIAL" ? [{ value: "PARTIAL", label: t("partial", { free: pct(free) }) } as const] : []),
          { value: "DECLINE", label: t("decline") },
        ]}
        value={result}
        onChange={(value) => { setResult(value); setFailed(false); }}
        comment={reason}
        onCommentChange={setReason}
        // Only a declined request keeps a reason.
        commentLabel={result === "DECLINE" ? t("fieldReason") : undefined}
        commentRequired
        missing={missing()}
        outcome={result === "DECLINE" ? t("declineNext") : t("confirmNext", { after: pct(after) })}
        error={failed ? t("failed") : undefined}
        submitLabel={s("confirmDecision")}
        onSubmit={() => { if (result) setFailed(!onDecide(result, booked, reason.trim())); }}
      >
        {result !== "DECLINE" && (
          <div className="space-y-3">
            {result !== "PARTIAL" && (
              <TextInput
                label={t("fieldAllocation")}
                type="number"
                min={1}
                max={100}
                value={allocation || ""}
                onChange={(event) => setAllocation(Number(event.currentTarget.value) || 0)}
                className="max-w-40"
                classNames={{ input: "tabular-nums" }}
              />
            )}
            <p>{t("costLine", { cost: money(cost) })}</p>
            {r.remainingBudget !== null && cost > r.remainingBudget && <p className="text-warning">{t("overBudget", { amount: money(r.remainingBudget) })}</p>}
          </div>
        )}
      </DecisionForm>
    </AppDialog>
  );
}
