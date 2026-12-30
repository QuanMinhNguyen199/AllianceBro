"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { useFormatter, useTranslations } from "next-intl";
import { CheckCircle2, Circle, CircleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { reviewState } from "./review-state";
import { type Snapshot, criteria, type Decision } from "./workflow";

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
      <Checklist decision={decision} />
    </div>
  );
}

function Checklist({ decision }: { decision: Decision }) {
  const t = useTranslations("approvals");
  return (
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

export function ReviewProgress({ version, waiting }: { version: Snapshot; waiting?: ReactNode }) {
  const { stages, count, current } = reviewState(version);
  const b = useTranslations("businessCases");
  const t = useTranslations("approvals");
  const fmt = useFormatter();
  return (
    <section className={panel}>
      <div className="flex flex-wrap items-baseline justify-between gap-x-3">
        <h2 className={heading}>{b("progress")}</h2>
        <p className="text-sm text-muted-foreground">{b("count", { count, total: stages.length })}</p>
      </div>
      <ol className="mt-4">
        {stages.map(({ gate, stopped, decision }, index) => {
          const active = current === gate;
          return (
            <li key={gate} aria-current={active ? "step" : undefined}
              className="relative flex gap-3 pb-5 last:pb-0 not-last:before:absolute not-last:before:top-8 not-last:before:bottom-1 not-last:before:left-[13px] not-last:before:w-0.5 not-last:before:bg-border">
              {stopped ? <CircleAlert aria-hidden className="size-7 shrink-0 text-warning" /> : index < count
                ? <CheckCircle2 aria-hidden className="size-7 shrink-0 text-success" />
                : <span aria-hidden className={"grid size-7 shrink-0 place-items-center rounded-full text-sm " + (active ? "bg-primary font-semibold text-primary-foreground" : "bg-muted text-muted-foreground")}>{index + 1}</span>}
              <div className="flex min-w-0 flex-1 flex-wrap items-baseline justify-between gap-x-3 pt-1">
                <span className={active ? "font-semibold" : undefined}>{b(gate)}</span>
                <span className={"text-sm " + (stopped ? "font-medium text-warning" : active ? "font-medium text-primary" : "text-muted-foreground")}>
                  {decision ? t(decision.result) : active ? waiting ?? t("current") : t("notStarted")}
                </span>
                {decision && <span className="basis-full text-sm text-muted-foreground">
                  <span className="whitespace-nowrap">{decision.reviewer}</span> · <time className="whitespace-nowrap">{fmt.dateTime(decision.at, { day: "2-digit", month: "2-digit", year: "numeric" })}</time>
                </span>}
                {decision?.comment && <p className={"basis-full pt-1 text-sm whitespace-pre-wrap wrap-anywhere" + (stopped ? " font-medium" : "")}>{decision.comment}</p>}
                {decision && "checks" in decision && <div className="basis-full pt-1 text-sm"><Checklist decision={decision} /></div>}
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
