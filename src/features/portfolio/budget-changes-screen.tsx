"use client";

import { useState, type ReactNode } from "react";
import { useLocale, useTranslations } from "next-intl";
import { RowOpener } from "@/components/shared/data-table/row-actions";
import { DecisionForm } from "@/components/shared/forms/decision-form";
import { EmptyState } from "@/components/shared/feedback/empty-state";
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

      {/* The queue comes first, then the decision, then the past; on a wide screen the decision stays beside both lists. */}
      <div className={cn("grid min-w-0 gap-4 lg:gap-5", selected && "xl:grid-cols-[minmax(0,1fr)_24rem] xl:grid-rows-[auto_1fr] xl:items-start")}>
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
        <Section title={`${selected.projectCode} · ${selected.projectName}`} className="xl:sticky xl:top-0 xl:col-start-2 xl:row-span-2 xl:row-start-1">
          <RequestFacts request={selected} />
          {onDecide && (
            <RequestDecision
              key={selected.id}
              request={selected}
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
    <li data-card data-selected={selected || undefined} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3">
      <div className="basis-full"><RowOpener aria-pressed={selected} onClick={onSelect}>{r.projectCode + " · " + r.projectName}</RowOpener></div>
      <span className="text-sm whitespace-nowrap">{t(r.type === "CLOSURE" ? "typeClosure" : "typeBudget")}</span>
      <span className="text-sm whitespace-nowrap tabular-nums">{formatDate(r.submittedAt, locale)}</span>
      <span className="ml-auto text-right font-medium whitespace-nowrap tabular-nums">{amount}</span>
    </li>
  );
}

function RequestFacts({ request: r }: { request: GovernanceRequest }) {
  const t = useTranslations("portfolio.budgetChanges.facts");
  const b = useTranslations("portfolio.budgetChanges");
  const locale = useLocale();
  const money = (v: number) => formatMoney(v, "EUR", locale);
  const sender = r.submittedBy ?? b("theProjectManager");
  const numbers: [string, ReactNode][] = r.type === "CLOSURE"
    ? [
        [t("closureReason"), r.closureReason ?? b("completed")],
        [t("budget"), money(r.allocatedBudget)],
        [t("finalCost"), money(r.finalCost)],
        r.overBudget !== null
          ? [t("over"), <span key="over" className="text-danger">{money(r.overBudget)}</span>]
          : [t("unspent"), money(r.unspent)],
        [t("sender"), sender],
      ]
    : [
        [t(r.amount < 0 ? "release" : "ask"), money(Math.abs(r.amount))],
        [t("currentBudget"), money(r.allocatedBudget)],
        [t("spent"), money(r.spent)],
        [t("after"), money(r.budgetAfter)],
        ...(r.requestKey ? [[t("issue"), r.requestKey] satisfies [string, ReactNode]] : []),
        [t("sender"), sender],
      ];
  const texts: [string, string][] = r.type === "CLOSURE"
    ? [[t("handover"), r.handover ?? t("none")], [t("lessons"), r.lessonsLearned ?? t("none")]]
    : [[t("reason"), r.reason ?? t("none")]];

  return (
    <dl className="grid gap-2 text-sm">
      {numbers.map(([label, value]) => (
        <div key={label} className="flex justify-between gap-4">
          <dt className="text-muted-foreground">{label}</dt>
          <dd className="text-right font-medium tabular-nums">{value}</dd>
        </div>
      ))}
      {texts.map(([label, value]) => (
        <div key={label} className="grid gap-1 pt-1">
          <dt className="text-muted-foreground">{label}</dt>
          <dd className="whitespace-pre-line wrap-anywhere">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

function RequestDecision({ request: r, onDecide }: { request: GovernanceRequest; onDecide: (approved: boolean, comment: string) => boolean }) {
  const t = useTranslations("portfolio.budgetChanges.decide");
  const b = useTranslations("portfolio.budgetChanges");
  const s = useTranslations("shared");
  const locale = useLocale();
  const [result, setResult] = useState<"approve" | "reject">();
  const [comment, setComment] = useState("");
  const [failed, setFailed] = useState(false);
  const approved = result === "approve";
  const invalid = result && validateGovernanceDecision(approved, comment);

  return (
    <div className="border-t pt-4">
      <DecisionForm
        title={b("decisionTitle")}
        options={(["approve", "reject"] as const).map((value) => ({ value, label: t(value) }))}
        value={result}
        onChange={(value) => { setResult(value); setFailed(false); }}
        comment={comment}
        onCommentChange={setComment}
        commentLabel={t(result === "reject" ? "required" : "optional")}
        commentRequired={result === "reject"}
        missing={!result ? s("chooseDecision") : invalid ? t("commentRequired") : undefined}
        outcome={!approved ? t("rejectNext") : r.type === "CLOSURE" ? t("closureNext") : t("budgetNext", { after: formatMoney(r.budgetAfter, "EUR", locale) })}
        error={failed ? t("failed") : undefined}
        submitLabel={s("confirmDecision")}
        onSubmit={() => setFailed(!onDecide(approved, comment.trim()))}
      />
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
        <span className={cn("text-sm font-medium whitespace-nowrap", d.approved ? "text-ink-secondary" : "text-danger")}>
          {t("decidedChange", { verdict: t(d.approved ? "approved" : "rejected"), date: formatDate(d.decidedAt, locale), key: d.requestKey ?? "-" })}
        </span>
      )}
    </li>
  );
}
