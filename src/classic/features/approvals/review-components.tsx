"use client";

import Link from "next/link";
import { useFormatter, useTranslations } from "@/classic/i18n";
import { CheckCircle2, Circle, CircleAlert } from "lucide-react";
import { Button } from "@/classic/components/ui/button";
import { reviewState } from "@/features/approvals/review-state";
import { type Snapshot, criteria, type Decision } from "@/features/approvals/workflow";

export const panel = "min-w-0 rounded-lg border bg-card p-4 lg:p-5";
export const heading = "text-card-title font-semibold";

export function DecisionRecord({ decision }: { decision: Decision }) {
  const t = useTranslations("approvals");
  const fmt = useFormatter();
  return (
    <div className="space-y-3 text-sm">
      <p className="text-muted-foreground">{decision.reviewer} · {fmt.dateTime(decision.at, { dateStyle: "medium", timeStyle: "short" })}</p>
      <strong className={decision.result === "return" ? "text-danger" : "text-success"}>{t(decision.result)}</strong>
      {decision.comment && <p className="whitespace-pre-wrap wrap-anywhere">{decision.comment}</p>}
      <details>
        <summary className="cursor-pointer font-medium text-primary">{t("checklist")} · {criteria.filter((key) => decision.checks[key].checked).length}/{criteria.length}</summary>
        <ul className="mt-2 divide-y">
          {criteria.map((key) => {
            const { checked, note } = decision.checks[key];
            const Icon = checked ? CheckCircle2 : Circle;
            return (
              <li key={key} className="flex gap-2 py-2">
                <Icon className={"mt-0.5 size-4 shrink-0 " + (checked ? "text-success" : "text-muted-foreground")}
                  aria-label={t(checked ? "checked" : "unchecked")} />
                <div>{t(key)}{note && <p className="mt-1 wrap-anywhere text-muted-foreground">{note}</p>}</div>
              </li>
            );
          })}
        </ul>
      </details>
    </div>
  );
}

export function GateRecord({ gate, decision }: {
  gate: "businessOwner" | "finance" | "board";
  decision: NonNullable<Snapshot["boardDecision"]>;
}) {
  const b = useTranslations("businessCases");
  const t = useTranslations("approvals");
  const fmt = useFormatter();
  return (
    <div className="space-y-1 wrap-anywhere">
      <strong>{b(gate)} · {t(decision.result)}</strong>
      <p>{decision.reviewer} · {fmt.dateTime(decision.at, { dateStyle: "medium", timeStyle: "short" })}</p>
      <p className="whitespace-pre-wrap">{decision.comment}</p>
    </div>
  );
}

export function ReviewHistory({ versions, href }: { versions: Snapshot[]; href: (revision: number) => string }) {
  const t = useTranslations("approvals");
  const b = useTranslations("businessCases");
  const fmt = useFormatter();
  return (
    <section className={panel}>
      <h2 className={heading}>{b("history")}</h2>
      {!versions.length && <p className="mt-3 text-muted-foreground">{b("noHistory")}</p>}
      <ol className="divide-y">
        {versions.map((version) => (
          <li className="space-y-2 py-4" key={version.revision}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <strong>V{version.revision}</strong>
              <Button type="button" asChild variant="outline" size="sm">
                <Link href={href(version.revision)}>{b("viewLocked")}</Link>
              </Button>
            </div>
            <p className="text-sm text-muted-foreground">{t("sent")} · {fmt.dateTime(version.submittedAt, { dateStyle: "medium", timeStyle: "short" })}</p>
            {version.decision && <DecisionRecord decision={version.decision} />}
            {version.ownerDecision && <GateRecord gate="businessOwner" decision={version.ownerDecision} />}
            {version.financeDecision && <GateRecord gate="finance" decision={version.financeDecision} />}
            {version.boardDecision && <GateRecord gate="board" decision={version.boardDecision} />}
            <PendingReviewer version={version} />
          </li>
        ))}
      </ol>
    </section>
  );
}

function PendingReviewer({ version }: { version: Snapshot }) {
  const b = useTranslations("businessCases");
  const { current } = reviewState(version);
  return current ? <p>{b("waiting")} · {b(current)}</p> : null;
}

export function ReviewProgress(version: Snapshot) {
  const { stages, count, current } = reviewState(version);
  const b = useTranslations("businessCases");
  const t = useTranslations("approvals");
  return (
    <section className={panel}>
      <h2 className={heading}>{b("progress")} · {b("count", { count, total: stages.length })}</h2>
      <ol className="mt-4 space-y-4">
        {stages.map(({ gate, stopped, decision }, index) => {
          const active = current === gate;
          return (
            <li key={gate} className="flex items-center gap-3">
              {stopped ? <CircleAlert className="size-7 text-warning" /> : index < count
                ? <CheckCircle2 className="size-7 text-success" />
                : <span className={"grid size-7 shrink-0 place-items-center rounded-full " + (active ? "bg-primary text-white" : "bg-muted")}>{index + 1}</span>}
              {b(gate)}
              <span className="ml-auto text-right text-sm text-muted-foreground">
                {decision ? t(decision.result) : active ? t("current") : t("notStarted")}
              </span>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
