"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Button, UnstyledButton } from "@mantine/core";
import { Check, ChevronDown, Eye, X } from "lucide-react";
import { StatusBadge } from "@/components/shared/display/status-badge";
import { cn } from "@/lib/utils";
import { DecisionForm } from "@/components/shared/forms/decision-form";
import { ConfirmDialog } from "@/components/shared/feedback/confirm-dialog";
import { useMyActions } from "@/features/my-actions/provider";
import { heading } from "./review-components";
import type { BoardDecision } from "./workflow";
import type { PortfolioProposal } from "@/features/portfolio/what-if";
import { Pagination } from "@/components/shared/data-table/pagination";
import type { Verdict } from "./portfolio-decisions";
import { ProjectStatusDialog, ProposalImpact } from "./project-status-dialog";

type Result = BoardDecision["result"];
const choices = [
  { result: "approved", label: "approve", outcome: "fundingNext" },
  { result: "approvedWithConditions", label: "approveConditional", outcome: "fundingNext" },
  { result: "returned", label: "revisionAction", outcome: "revisionNext" },
  { result: "rejected", label: "reject", outcome: "rejectNext" },
] as const;

export function BoardActions({ submit }: { submit: (result: Result, comment: string) => boolean }) {
  const t = useTranslations("approvals");
  const [result, setResult] = useState<Result>();
  const [comment, setComment] = useState("");
  const [failed, setFailed] = useState(false);
  const chosen = choices.find((choice) => choice.result === result);
  return (
    <DecisionForm
      title={t("investmentDecision")}
      options={choices.map((choice) => ({ value: choice.result, label: t(choice.label) }))}
      value={result}
      onChange={(value) => { setResult(value); setFailed(false); }}
      comment={comment}
      onCommentChange={setComment}
      commentLabel={t("requiredRationale")}
      commentRequired
      missing={!chosen ? t("chooseDecision") : comment.trim() ? undefined : t("needRationale")}
      outcome={chosen && t(chosen.outcome)}
      error={failed ? t("failed") : undefined}
      submitLabel={t("archSubmit")}
      onSubmit={() => { if (result) setFailed(!submit(result, comment.trim())); }}
    />
  );
}

const pageSize = 10;

export function PortfolioDecisions() {
  const t = useTranslations("approvals");
  const actions = useMyActions();
  const [selected, select] = useState<string | null>();
  const [page, setPage] = useState(1);
  const [details, setDetails] = useState<string>();
  const [dialog, setDialog] = useState<{ id: string; result: Verdict }>();
  const [message, setMessage] = useState("");
  const [error, setError] = useState(false);
  if (!actions?.pending) return null;
  const { pending } = actions;
  const current = Math.min(page, Math.max(1, Math.ceil(pending.length / pageSize)));
  const visible = pending.slice((current - 1) * pageSize, current * pageSize);
  const active = selected === null ? undefined : visible.find(p => p.id === selected) ?? visible[0];
  const detail = visible.find(p => p.id === details);
  const deciding = visible.find(p => p.id === dialog?.id);
  const label = (p: PortfolioProposal) => t(`proposal.${p.kind}`, { days: p.impact.scheduleDays, target: p.target ?? "" });
  if (!pending.length && !message) return null;

  return (
    <section className="@container mt-8 mb-4 shrink-0 text-sm">
      <header className="space-y-1">
        <h2 className={heading}>{t("proposals")}</h2>
        {!pending.length && <p className="text-muted-foreground">{t("noneLeft")}</p>}
        {message && <p role="status" className="font-medium">{message}</p>}
      </header>
      {visible.map(p => {
        const expanded = active === p;
        const impactId = "impact-" + p.id;
        return (
          <div key={p.id} className={cn("mt-3 overflow-hidden rounded-lg border", expanded && "border-selected-border")}>
            <div data-card className={cn("flex flex-col gap-3 px-3 py-3 @sm:px-4 @4xl:flex-row @4xl:items-center", expanded ? "bg-selected" : "hover:bg-row-hover")}>
              <UnstyledButton className="flex min-w-0 flex-1 items-center gap-3 rounded-sm wrap-anywhere"
                data-card-action aria-expanded={expanded} aria-controls={impactId} onClick={() => select(expanded ? null : p.id)}>
                <ChevronDown data-chevron aria-hidden className={cn("size-4 shrink-0 text-primary", !expanded && "-rotate-90")} />
                <span className="min-w-0 space-y-1">
                  <span className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                    <span className="font-semibold">{p.projectName}</span>
                    <span className="text-muted-foreground">{p.code}</span>
                    <StatusBadge label={label(p)} tone={p.kind === "DEFER" ? "warning" : p.kind === "STOP" ? "danger" : "info"}
                      className="text-left whitespace-normal" />
                  </span>
                </span>
              </UnstyledButton>
              <div className="flex flex-wrap items-center gap-2 @max-sm:grid @max-sm:grid-cols-2 @max-sm:[&>button:first-child]:col-span-2 @max-sm:[&>button]:h-10">
                <Button
                  variant="subtle"
                  className="hover:bg-card"
                  aria-label={t("proposal.title") + " · " + p.code}
                  onClick={() => setDetails(p.id)}
                  leftSection={<Eye aria-hidden />}
                >{t("proposal.title")}</Button>
                {(["reject", "confirm"] as const).map(result => (
                  <Button
                    key={result}
                    variant={result === "confirm" ? "filled" : "default"}
                    className={result === "reject" ? "border-danger-border bg-card text-danger hover:bg-danger-subtle hover:text-danger" : undefined}
                    aria-label={t(result) + " " + p.code}
                    onClick={() => { select(p.id); setError(false); setDialog({ id: p.id, result }); }}
                    leftSection={result === "confirm" ? <Check aria-hidden /> : <X aria-hidden />}
                  >
                    {t(result)}
                  </Button>
                ))}
              </div>
            </div>
            <div id={impactId} hidden={!expanded} data-reveal>
              {expanded && <ProposalImpact proposal={p} />}
            </div>
          </div>
        );
      })}
      {pending.length > pageSize && <Pagination className="pb-0" page={current} pageSize={pageSize} total={pending.length}
        onPageChange={next => { select(undefined); setPage(next); }} />}
      {detail && <ProjectStatusDialog proposal={detail} onClose={() => setDetails(undefined)} />}
      {dialog && deciding && <ConfirmDialog open onOpenChange={open => { if (!open) setDialog(undefined); }}
        title={t(dialog.result) + " · " + label(deciding) + " · " + deciding.code}
        confirmLabel={t(dialog.result)} destructive={dialog.result === "reject"}
        description={error ? t("failed") : t(dialog.result === "reject" ? "rejectHint" : "confirmHint")}
        onConfirm={() => {
          if (!actions.resolve(deciding.id, dialog.result)) return setError(true);
          setMessage(deciding.code + " · " + deciding.projectName + " · " + t(dialog.result === "confirm" ? "confirmed" : "rejected"));
          setPage(Math.min(current, Math.max(1, Math.ceil((pending.length - 1) / pageSize))));
          setDialog(undefined);
        }} />}
    </section>
  );
}
