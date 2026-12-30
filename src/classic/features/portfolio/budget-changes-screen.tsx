"use client";

import { useId, useState, type ReactNode } from "react";
import { Info } from "lucide-react";
import { useLocale, useTranslations } from "@/classic/i18n";
import { PageHeader } from "@/classic/components/shared/display/page-header";
import { EmptyState } from "@/classic/components/shared/feedback/empty-state";
import { Button } from "@/classic/components/ui/button";
import { Textarea } from "@/classic/components/ui/textarea";
import { formatDate, formatMoney } from "@/lib/formatters";
import { cn } from "@/lib/utils";
import { latestDecided, sortWaiting, type BudgetChangeQueue, type DecidedRequest, type GovernanceRequest } from "@/features/portfolio/budget-change-model";
import { validateGovernanceDecision } from "@/features/portfolio/governance-decisions";

interface BudgetChangesProps {
  data: BudgetChangeQueue;
  // shown only with portfolio.decide; returns false when nothing was saved
  onDecide?: (request: GovernanceRequest, approved: boolean, comment: string) => boolean;
}

export function BudgetChanges({ data, onDecide }: BudgetChangesProps) {
  const t = useTranslations("portfolio.budgetChanges");
  const [message, setMessage] = useState<string | null>(null);
  const waiting = sortWaiting(data.waiting);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  // The first request is selected until the user picks another, like the Canvas gallery.
  const selected = waiting.find((r) => r.id === selectedId) ?? waiting[0] ?? null;

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title={t("title")} description={t("subtitle")} />
      {message && (
        <p role="status" className="rounded-lg border border-success-border bg-success-subtle px-4 py-3 text-body text-success">
          {message}
        </p>
      )}

      <Card title={t("waitingTitle")}>
        {waiting.length === 0 ? (
          <EmptyState description={t("waitingEmpty")} />
        ) : (
          <ul className="flex flex-col divide-y divide-border rounded-lg border border-border">
            {waiting.map((r) => (
              <WaitingRow key={r.id} request={r} selected={r.id === selected?.id} onSelect={() => setSelectedId(r.id)} />
            ))}
          </ul>
        )}
      </Card>

      {selected && (
        <Card title={t("decisionTitle")}>
          <DecisionDetail request={selected} />
          {onDecide && (
            <DecisionForm
              key={selected.id}
              onDecide={(approved, comment) => {
                if (!onDecide(selected, approved, comment)) return false;
                setSelectedId(null);
                setMessage(t(approved ? "decide.approvedMsg" : "decide.rejectedMsg", { code: selected.projectCode }));
                return true;
              }}
            />
          )}
          <p className="flex items-start gap-2 rounded-lg border border-info-border bg-info-subtle px-3 py-2 text-caption text-info">
            <Info className="mt-0.5 size-3.5 shrink-0" aria-hidden />
            {t("decisionNote")}
          </p>
        </Card>
      )}

      <Card title={t("decidedTitle")}>
        {data.decided.length === 0 ? (
          <EmptyState description={t("decidedEmpty")} />
        ) : (
          <ul className="flex flex-col divide-y divide-border">
            {latestDecided(data.decided).map((d) => (
              <DecidedRow key={d.id} item={d} />
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}

function WaitingRow({ request: r, selected, onSelect }: { request: GovernanceRequest; selected: boolean; onSelect: () => void }) {
  const t = useTranslations("portfolio.budgetChanges");
  const locale = useLocale();
  const money = (v: number) => formatMoney(v, "EUR", locale);
  const date = formatDate(r.submittedAt, locale);
  const line =
    r.type === "CLOSURE"
      ? t("closureLine", { reason: r.closureReason ?? t("completed"), date })
      : t("issueLine", { key: r.requestKey ?? "-", date });
  const amount =
    r.type === "CLOSURE"
      ? t("closeAmount", { amount: money(r.unspent) })
      : r.amount < 0
        ? t("releaseAmount", { amount: money(-r.amount) })
        : t("askAmount", { amount: money(r.amount) });

  return (
    <li className={cn("flex flex-wrap items-center justify-between gap-3 px-4 py-3", selected && "bg-selected")}>
      <div className="min-w-0">
        <p className="font-medium">
          {r.projectCode} {r.projectName}
        </p>
        <p className="text-caption text-ink-secondary">{line}</p>
      </div>
      <div className="flex items-center gap-3">
        <span className="font-medium tabular-nums">{amount}</span>
        <Button variant={selected ? "outline" : "ghost"} size="sm" aria-pressed={selected} onClick={onSelect}>
          {t(selected ? "selected" : "open")}
        </Button>
      </div>
    </li>
  );
}

function DecisionDetail({ request: r }: { request: GovernanceRequest }) {
  const t = useTranslations("portfolio.budgetChanges");
  const locale = useLocale();
  const money = (v: number) => formatMoney(v, "EUR", locale);
  const who = r.submittedBy ?? t("theProjectManager");

  if (r.type === "CLOSURE") {
    return (
      <div className="flex flex-col gap-2 text-body">
        <p className="font-semibold">{t("closeHeading", { code: r.projectCode, name: r.projectName, reason: r.closureReason ?? t("completed") })}</p>
        <ul className="flex list-disc flex-col gap-1 pl-5">
          <li>
            {t("closureBudget", { budget: money(r.allocatedBudget), cost: money(r.finalCost), unspent: money(r.unspent) })}
            {r.overBudget !== null && <span className="text-danger"> {t("overBudget", { amount: money(r.overBudget) })}</span>}
          </li>
          <li>
            {t("handover")} <span className="whitespace-pre-line">{r.handover ?? t("none")}</span>
          </li>
          <li>
            {t("lessons")} {r.lessonsLearned ?? "-"}
          </li>
          <li>{t("requestedBy", { name: who, date: formatDate(r.submittedAt, locale) })}</li>
        </ul>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-2 text-body">
      <p className="font-semibold">
        {r.amount < 0
          ? t("changeRelease", { code: r.projectCode, name: r.projectName, amount: money(-r.amount) })
          : t("changeAsk", { code: r.projectCode, name: r.projectName, amount: `+${money(r.amount)}` })}
      </p>
      <ul className="flex list-disc flex-col gap-1 pl-5">
        <li>{t("currentBudget", { budget: money(r.allocatedBudget), spent: money(r.spent), after: money(r.budgetAfter) })}</li>
        <li>
          {t("reason")} {r.reason ?? "-"}
        </li>
        <li>{t("raisedFrom", { key: r.requestKey ?? "-", name: who })}</li>
      </ul>
    </div>
  );
}

function DecisionForm({ onDecide }: { onDecide: (approved: boolean, comment: string) => boolean }) {
  const t = useTranslations("portfolio.budgetChanges.decide");
  const id = useId();
  const [comment, setComment] = useState("");
  const [error, setError] = useState<string | null>(null);

  function decide(approved: boolean) {
    if (validateGovernanceDecision(approved, comment)) return setError(t("commentRequired"));
    if (!onDecide(approved, comment.trim())) setError(t("failed"));
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col gap-1.5">
        <label htmlFor={id} className="text-body font-medium">
          {t("commentLabel")}
        </label>
        <Textarea id={id} rows={2} value={comment} placeholder={t("commentPlaceholder")} onChange={(e) => setComment(e.target.value)} aria-invalid={!!error} />
      </div>
      {error && (
        <p role="alert" className="text-body text-danger">
          {error}
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        <Button onClick={() => decide(true)}>{t("approve")}</Button>
        <Button variant="destructive" onClick={() => decide(false)}>
          {t("reject")}
        </Button>
      </div>
      <p className="text-caption text-muted-foreground">{t("demoNote")}</p>
    </div>
  );
}

function DecidedRow({ item: d }: { item: DecidedRequest }) {
  const t = useTranslations("portfolio.budgetChanges");
  const locale = useLocale();
  const money = (v: number) => formatMoney(v, "EUR", locale);

  return (
    <li className="flex flex-col gap-0.5 py-2 text-body">
      <span>
        <span className="font-medium">
          {d.projectCode} {d.projectName}
        </span>
        {" · "}
        {d.type === "CLOSURE"
          ? `${t(d.approved ? "closureApproved" : "closureReturned")}${d.comment ? `: ${d.comment}` : ""}`
          : d.amount !== null && d.amount < 0
            ? t("releaseAmount", { amount: money(-d.amount) })
            : t("askAmount", { amount: money(d.amount ?? 0) })}
      </span>
      {d.type === "BUDGET_CHANGE" && (
        <span className={cn("text-caption", d.approved ? "text-success" : "text-danger")}>
          {t("decidedChange", { verdict: t(d.approved ? "approved" : "rejected"), date: formatDate(d.decidedAt, locale), key: d.requestKey ?? "-" })}
        </span>
      )}
    </li>
  );
}

function Card({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3 rounded-lg border border-border bg-card p-4">
      <h2 className="text-card-title font-semibold">{title}</h2>
      {children}
    </section>
  );
}
