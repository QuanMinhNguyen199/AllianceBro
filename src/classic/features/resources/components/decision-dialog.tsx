"use client";

import { useId, useState } from "react";
import { useLocale, useTranslations } from "@/classic/i18n";
import { Button } from "@/classic/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/classic/components/ui/dialog";
import { Input } from "@/classic/components/ui/input";
import { Textarea } from "@/classic/components/ui/textarea";
import { formatDate, formatMoney, formatPercent } from "@/lib/formatters";
import { bookedCost, freeCapacity, validateDecision, type DecisionError, type DecisionKind } from "@/features/resources/decisions";
import type { BookingRequest } from "@/features/resources/model";

interface DecisionDialogProps {
  request: BookingRequest;
  // returns false when nothing was saved
  onDecide: (kind: DecisionKind, allocation: number, reason: string) => boolean;
  onClose: () => void;
}

export function DecisionDialog({ request: r, onDecide, onClose }: DecisionDialogProps) {
  const t = useTranslations("resources.bookings.decision");
  const locale = useLocale();
  const pct = (v: number) => formatPercent(v, "percent", locale, 0);
  const ids = { allocation: useId(), reason: useId() };
  const [allocation, setAllocation] = useState(r.allocation);
  const [reason, setReason] = useState("");
  const [error, setError] = useState<DecisionError | "failed" | null>(null);
  const free = freeCapacity(r);
  const cost = bookedCost(r, allocation);
  const after = r.peakLoad + allocation;

  function decide(kind: DecisionKind) {
    const booked = kind === "PARTIAL" ? free : allocation;
    const invalid = validateDecision(r, kind, booked, reason);
    if (invalid) return setError(invalid);
    if (!onDecide(kind, booked, reason.trim())) setError("failed");
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[90dvh] grid-cols-[minmax(0,1fr)] overflow-y-auto wrap-anywhere sm:max-w-2xl sm:p-6">
        <DialogHeader className="pr-6 text-left">
          <DialogTitle>{t("title", { person: r.person, project: r.projectCode })}</DialogTitle>
          <DialogDescription>
            {t("summary", { role: r.role, asked: pct(r.allocation), from: formatDate(r.from, locale), to: formatDate(r.to, locale), peak: pct(r.peakLoad), free: pct(free) })}
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-2 rounded-lg border bg-muted/40 p-3">
          <label htmlFor={ids.allocation} className="text-body font-medium">
            {t("fieldAllocation")}
            <span className="ml-1 font-normal text-ink-secondary">{t("allocationHint")}</span>
          </label>
          <Input
            id={ids.allocation}
            type="number"
            min={1}
            max={100}
            value={allocation}
            onChange={(e) => setAllocation(Number(e.target.value) || 0)}
            aria-invalid={error === "allocation"}
            className="h-control max-w-32 bg-card tabular-nums"
          />
          <p className="text-caption text-ink-secondary">{t("costLine", { cost: formatMoney(cost, "EUR", locale) })}</p>
          {r.remainingBudget !== null && cost > r.remainingBudget && <p className="text-caption text-warning">{t("overBudget", { amount: formatMoney(r.remainingBudget, "EUR", locale) })}</p>}
          {after > 100 && <p className="text-caption text-danger">{t("overCapacity", { after: pct(after) })}</p>}
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor={ids.reason} className="text-body font-medium">
            {t("fieldReason")}
          </label>
          <Textarea id={ids.reason} rows={2} value={reason} placeholder={t("reasonPlaceholder")} onChange={(e) => setReason(e.target.value)} aria-invalid={error === "reason"} />
        </div>

        {error && (
          <p role="alert" className="text-body text-danger">
            {error === "failed" ? t("failed") : t(`error.${error}`)}
          </p>
        )}
        <div className="flex flex-wrap justify-end gap-2 border-t pt-4 [&_button]:h-control max-sm:[&_button]:w-full max-sm:[&_button]:whitespace-normal">
          <Button disabled={after > 100} onClick={() => decide("CONFIRM")}>{t("confirm", { allocation: pct(allocation) })}</Button>
          {after > 100 && free > 0 && (
            <Button variant="outline" onClick={() => decide("PARTIAL")}>
              {t("partial", { free: pct(free) })}
            </Button>
          )}
          <Button variant="destructive" onClick={() => decide("DECLINE")}>
            {t("decline")}
          </Button>
          <Button variant="ghost" onClick={onClose}>
            {t("cancel")}
          </Button>
        </div>
        <p className="text-caption text-muted-foreground">{t("demoNote")}</p>
      </DialogContent>
    </Dialog>
  );
}
