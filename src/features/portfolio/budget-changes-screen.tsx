"use client";

import { useId, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { EmptyState } from "@/components/shared/feedback/empty-state";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { formatDate, formatMoney } from "@/lib/formatters";
import { cn } from "@/lib/utils";
import { latestDecided, sortWaiting, type BudgetChangeQueue, type DecidedRequest, type GovernanceRequest } from "./budget-change-model";
import { validateGovernanceDecision } from "./governance-decisions";
import { Section } from "@/components/shared/display/section";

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
      <h1 className="sr-only">{t("title")}</h1>
      {message && (
        <p role="status" className="rounded-lg border border-success-border bg-success-subtle px-4 py-3 text-body text-success">
          {message}
        </p>
      )}

      <Section title={t("waitingTitle")}>
        {waiting.length === 0 ? (
          <EmptyState title={t("waitingEmpty")} />
        ) : (
          <ul className="flex flex-col divide-y divide-border rounded-lg border border-border">
            {waiting.map((r) => (
              <WaitingRow key={r.id} request={r} selected={r.id === selected?.id} onSelect={() => setSelectedId(r.id)} />
            ))}
          </ul>
        )}
      </Section>

      {selected && (
        <Section title={t("decisionTitle")}>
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
        </Section>
      )}

      <Section title={t("decidedTitle")}>
        {data.decided.length === 0 ? (
          <EmptyState title={t("decidedEmpty")} />
        ) : (
          <ul className="flex flex-col divide-y divide-border">
            {latestDecided(data.decided).map((d) => (
              <DecidedRow key={d.id} item={d} />
            ))}
          </ul>
        )}
      </Section>
    </div>
  );
}

function WaitingRow({ request: r, selected, onSelect }: { request: GovernanceRequest; selected: boolean; onSelect: () => void }) {
  const t = useTranslations("portfolio.budgetChanges");
  const locale = useLocale();
  const money = (v: number) => formatMoney(v, "EUR", locale);
  const amount =
    r.type === "CLOSURE"
      ? t("closeAmount", { amount: money(r.unspent) })
      : r.amount < 0
        ? t("releaseAmount", { amount: money(-r.amount) })
        : t("askAmount", { amount: money(r.amount) });

  return (
    <li className={cn("flex flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3", selected && "bg-selected")}>
      <span className="min-w-48 flex-1 font-medium">{r.projectCode} · {r.projectName}</span>
      <span className="w-32 text-sm whitespace-nowrap">{t(r.type === "CLOSURE" ? "typeClosure" : "typeBudget")}</span>
      <span className="w-24 text-sm whitespace-nowrap tabular-nums">{formatDate(r.submittedAt, locale)}</span>
      <span className="w-44 text-right font-medium whitespace-nowrap tabular-nums max-sm:w-auto">{amount}</span>
      <div className="flex w-24 justify-end max-sm:ml-auto">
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
        <Textarea id={id} rows={2} value={comment} onChange={(e) => setComment(e.target.value)} aria-invalid={!!error} />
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
    </div>
  );
}

function DecidedRow({ item: d }: { item: DecidedRequest }) {
  const t = useTranslations("portfolio.budgetChanges");
  const locale = useLocale();
  const money = (v: number) => formatMoney(v, "EUR", locale);

  return (
    <li className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-2.5 text-body">
      <span>
        <span className="font-medium">
          {d.projectCode} · {d.projectName}
        </span>
        {" · "}
        {d.type === "CLOSURE"
          ? `${t(d.approved ? "closureApproved" : "closureReturned")}${d.comment ? `: ${d.comment}` : ""}`
          : d.amount !== null && d.amount < 0
            ? t("releaseAmount", { amount: money(-d.amount) })
            : t("askAmount", { amount: money(d.amount ?? 0) })}
      </span>
      {d.type === "BUDGET_CHANGE" && (
        <span className={cn("text-sm font-medium whitespace-nowrap", d.approved ? "text-success" : "text-danger")}>
          {t("decidedChange", { verdict: t(d.approved ? "approved" : "rejected"), date: formatDate(d.decidedAt, locale), key: d.requestKey ?? "-" })}
        </span>
      )}
    </li>
  );
}
