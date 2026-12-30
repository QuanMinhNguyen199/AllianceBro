"use client";

import { useId, useState, type ReactNode } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { formatDate, formatMoney } from "@/lib/formatters";
import type { Rag } from "../model";
import { ragDimensions } from "../status-model";
import { rationaleRequired, validatePublish, type ReportError, type ReportForm, type ReportSuggestion } from "../status-report-form";
import { ConfirmDialog } from "@/components/shared/feedback/confirm-dialog";

const RAGS: Rag[] = ["GREEN", "AMBER", "RED"];

interface StatusReportFormCardProps {
  code: string;
  suggestion: ReportSuggestion;
  draft: ReportForm | null;
  // returns false when nothing was saved
  onSave: (form: ReportForm, status: "DRAFT" | "PUBLISHED") => boolean;
  onCancel: () => void;
}

export function StatusReportFormCard({ code, suggestion: s, draft, onSave, onCancel }: StatusReportFormCardProps) {
  const t = useTranslations("projects");
  const locale = useLocale();
  const money = (v: number) => formatMoney(v, "EUR", locale);
  const ids = { summary: useId(), achievements: useId(), next: useId(), rationale: useId(), eac: useId(), rag: useId() };
  const [form, setForm] = useState<ReportForm>(
    () =>
      draft ?? {
        rag: Object.fromEntries(ragDimensions.map((d) => [d, s.rag[d] ?? "GREEN"])) as ReportForm["rag"],
        summary: "",
        achievements: "",
        nextPriorities: "",
        rationale: "",
        eac: Math.round(s.suggestedEac),
      },
  );
  const [error, setError] = useState<ReportError | "failed" | null>(null);
  const [confirming, setConfirming] = useState(false);
  const set = <K extends keyof ReportForm>(key: K, value: ReportForm[K]) => setForm((f) => ({ ...f, [key]: value }));
  const needRationale = rationaleRequired(form, s);
  const eac = form.eac ?? s.suggestedEac;

  function save(status: "DRAFT" | "PUBLISHED") {
    if (!onSave(form, status)) setError("failed");
  }

  function askPublish() {
    const invalid = validatePublish(form, s);
    setError(invalid);
    if (!invalid) setConfirming(true);
  }

  const period = { code, week: s.week, from: formatDate(s.periodStart, locale), to: formatDate(s.periodEnd, locale) };

  return (
    <section className="flex flex-col gap-4 rounded-lg border border-border bg-card p-4 xl:p-5">
      <div>
        <h2 className="text-card-title font-semibold">{t(draft ? "status.report.formDraft" : "status.report.formNew", period)}</h2>
      </div>

      <div className="grid gap-3 @xs:grid-cols-2 @lg:grid-cols-3 @min-[62rem]:grid-cols-6">
        {ragDimensions.map((d) => (
          <div key={d} className="flex min-w-0 flex-col justify-end gap-1.5">
            <label htmlFor={`${ids.rag}-${d}`} className="text-body font-medium">
              {t(`dimension.${d}`)}
              <span className="text-danger"> *</span>
            </label>
            <Select value={form.rag[d]} onValueChange={(v) => set("rag", { ...form.rag, [d]: v as Rag })}>
              <SelectTrigger id={`${ids.rag}-${d}`} className="w-full data-[size=default]:h-control">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {RAGS.map((r) => (
                  <SelectItem key={r} value={r}>
                    <span aria-hidden className={`size-2 shrink-0 rounded-full ${r === "RED" ? "bg-danger" : r === "AMBER" ? "bg-warning" : "bg-success"}`} />
                    {t(`rag.${r}`)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        ))}
      </div>

      <Field id={ids.summary} label={t("status.report.summaryLabel")} required>
        <Textarea id={ids.summary} rows={3} value={form.summary} onChange={(e) => set("summary", e.target.value)} aria-invalid={error === "summary"} />
      </Field>
      <div className="grid gap-3 @2xl:grid-cols-2">
        <Field id={ids.achievements} label={t("status.report.achievementsLabel")} required>
          <Textarea
            id={ids.achievements}
            rows={3}
            value={form.achievements}
            onChange={(e) => set("achievements", e.target.value)}
            aria-invalid={error === "achievements"}
          />
        </Field>
        <Field id={ids.next} label={t("status.report.nextLabel")} required>
          <Textarea
            id={ids.next}
            rows={3}
            value={form.nextPriorities}
            onChange={(e) => set("nextPriorities", e.target.value)}
            aria-invalid={error === "nextPriorities"}
          />
        </Field>
      </div>
      <Field
        id={ids.rationale}
        label={t("status.report.rationaleLabel")}
        required={needRationale}
      >
        <Textarea id={ids.rationale} rows={3} value={form.rationale} onChange={(e) => set("rationale", e.target.value)} aria-invalid={error === "rationale"} />
      </Field>
      <Field
        id={ids.eac}
        label={t("status.report.eacLabel")}
      >
        <Input
          id={ids.eac}
          type="number"
          min={0}
          value={form.eac ?? ""}
          onChange={(e) => set("eac", e.target.value === "" ? null : Number(e.target.value))}
          className="h-control max-w-60 tabular-nums"
        />
      </Field>
      {eac > s.approvedBudget && <p className="text-body text-danger">{t("status.report.eacOver", { amount: money(eac - s.approvedBudget) })}</p>}

      {error && (
        <p role="alert" className="text-body text-danger">
          {error === "failed" ? t("status.report.failed") : t(`status.report.error.${error}`)}
        </p>
      )}
      <div className="flex flex-wrap justify-end gap-2 border-t pt-4 [&_button]:h-control @max-lg:[&_button]:w-full">
        <Button variant="ghost" onClick={onCancel}>
          {t("status.report.cancel")}
        </Button>
        <Button variant="outline" onClick={() => save("DRAFT")}>
          {t("status.report.saveDraft")}
        </Button>
        <Button onClick={askPublish}>{t("status.report.publish")}</Button>
      </div>
      <ConfirmDialog
        open={confirming}
        onOpenChange={setConfirming}
        title={t("status.report.publish")}
        description={t("status.report.publishNote")}
        confirmLabel={t("status.report.publish")}
        onConfirm={() => {
          setConfirming(false);
          save("PUBLISHED");
        }}
      />
    </section>
  );
}

function Field({ id, label, required = false, children }: { id: string; label: string; required?: boolean; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-body font-medium">
        {label}
        {required && <span className="text-danger"> *</span>}
      </label>
      {children}
    </div>
  );
}
