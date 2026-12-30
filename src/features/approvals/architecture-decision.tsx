"use client";

import { useState, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { blankChecks, criteria, results, invalidAssessment, type Result, type Assessment } from "./workflow";
import { panel, heading } from "./review-components";

export function ArchitectureDecision({ children, onSubmit }: { children: ReactNode; onSubmit: (input: Assessment) => boolean }) {
  const t = useTranslations("approvals");
  const [checks, setChecks] = useState(blankChecks);
  const [comment, setComment] = useState("");
  const [result, setResult] = useState<Result>();
  const [failed, setFailed] = useState(false);
  const issue = result ? invalidAssessment({ checks, result, comment }) : "choose";
  const count = criteria.filter((key) => checks[key].checked).length;
  return (
    <div className="grid min-w-0 items-start gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(300px,22%)]">
      <div className="min-w-0 space-y-4">
        {children}
        <section className={panel}>
          <h2 className={heading}>{t("checklist")} · {t("archProgress", { count, total: criteria.length })}</h2>
          <div className="mt-2">
            {criteria.map((key) => {
              const check = checks[key];
              const required = result === "conditional" && !check.checked;
              return (
                <div key={key} className="grid items-center gap-2 py-2.5">
                  <label className="flex cursor-pointer items-start gap-3">
                    <input type="checkbox" checked={check.checked} className="mt-0.5 size-4 shrink-0 accent-primary"
                      onChange={(e) => setChecks({ ...checks, [key]: { ...check, checked: e.target.checked } })} />
                    {t(key)}
                  </label>
                  {(check.checked || check.note || result === "conditional") && <Input aria-label={t("note") + " · " + t(key)} placeholder={t("note") + (required ? " *" : "")}
                    required={required} value={check.note} className="h-control bg-muted"
                    onChange={(e) => setChecks({ ...checks, [key]: { ...check, note: e.target.value } })} />}
                </div>
              );
            })}
          </div>
        </section>
      </div>
      <section className="min-w-0 overflow-hidden rounded-lg border bg-card xl:sticky xl:top-4">
        <header className="p-4 pb-0">
          <h2 className={heading}>{t("decision")}</h2>
        </header>
        <div className="space-y-4 p-4">
          <div className="grid gap-2 sm:grid-cols-3 xl:grid-cols-1">
            {results.map((key) => (
              <Button className="h-auto min-h-10 justify-start whitespace-normal" key={key} type="button" aria-pressed={result === key}
                variant={result === key ? "default" : "outline"} onClick={() => setResult(key)}>{t(key)}</Button>
            ))}
          </div>
          <label className="block space-y-2">
            <span className="text-sm font-medium">{t("archSummary")} ({t(result && result !== "fit" ? "requiredArch" : "optionalArch")})</span>
            <Textarea className="min-h-24 bg-muted" placeholder={t("archPlaceholder")} required={!!result && result !== "fit"} value={comment} onChange={(e) => setComment(e.target.value)} />
          </label>
          <div className="space-y-2">
            {issue && <p role="status" className="text-sm text-muted-foreground">{t(issue)}</p>}
            <Button className="w-full" disabled={!!issue} onClick={() => {
              if (result && !issue) setFailed(!onSubmit({ checks, result, comment }));
            }}>{t("archSubmit")}</Button>
          </div>
          {failed && <p role="alert" className="text-danger">{t("failed")}</p>}
        </div>
      </section>
    </div>
  );
}
