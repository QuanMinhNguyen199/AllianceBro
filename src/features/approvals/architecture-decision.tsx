"use client";

import { useState, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import { CheckProgress } from "@/components/shared/display/check-progress";
import { DecisionForm } from "@/components/shared/forms/decision-form";
import type { SolutionArchitecture } from "@/features/business-cases/architecture";
import { ArchitectureChecklist } from "./architecture-checklist";
import { panel } from "./review-components";
import { blankChecks, criteria, invalidAssessment, missingWork, results, type Assessment, type Result } from "./workflow";

export function ArchitectureDecision({ architecture, extras, onSubmit }: {
  architecture?: SolutionArchitecture;
  extras: ReactNode;
  onSubmit: (input: Assessment) => boolean;
}) {
  const t = useTranslations("approvals");
  const [checks, setChecks] = useState(blankChecks);
  const [comment, setComment] = useState("");
  const [result, setResult] = useState<Result>();
  const [failed, setFailed] = useState(false);
  const count = criteria.filter((key) => checks[key].checked).length;

  // Whether the decision may be confirmed is up to invalidAssessment; this only words what is left.
  function missing() {
    if (!result) return t("choose");
    const input = { checks, result, comment };
    if (!invalidAssessment(input)) return;
    const left = missingWork(input);
    if (left.checks) return t("needChecks", { count: left.checks });
    if (result === "return") return t("needReason");
    if (left.comment && left.notes) return t("needBoth", { count: left.notes });
    return left.notes ? t("needNotes", { count: left.notes }) : t("needConclusion");
  }

  return (
    <div className="grid min-w-0 gap-4 xl:grid-cols-[minmax(0,1fr)_22rem] xl:grid-rows-[auto_1fr]">
      <ArchitectureChecklist value={architecture} checks={checks} noteRequired={result === "conditional"}
        onChange={(key, check) => setChecks((all) => ({ ...all, [key]: check }))} />
      <section className={panel + " xl:row-span-2"}>
        <div className="xl:sticky xl:top-5">
          <DecisionForm
            title={t("decision")}
            before={<CheckProgress className="hidden xl:block" label={t("archProgress", { count, total: criteria.length })} value={count} max={criteria.length} />}
            options={results.map((value) => ({ value, label: t(value) }))}
            value={result}
            onChange={(value) => { setResult(value); setFailed(false); }}
            comment={comment}
            onCommentChange={setComment}
            commentLabel={t(result === "conditional" ? "conclusionRequired" : result === "return" ? "unfitReason" : "conclusion")}
            commentRequired={!!result && result !== "fit"}
            missing={missing()}
            outcome={t(result === "return" ? "backToOwner" : "nextGate")}
            error={failed ? t("failed") : undefined}
            submitLabel={t("archSubmit")}
            onSubmit={() => { if (result) setFailed(!onSubmit({ checks, result, comment })); }}
          />
        </div>
      </section>
      {/* Read later, so on a narrow screen it comes after the decision. */}
      {extras}
    </div>
  );
}
