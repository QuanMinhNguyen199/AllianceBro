"use client";

import { useState } from "react";
import { useFormatter, useTranslations } from "@/classic/i18n";
import { Check, ChevronDown, Eye, X } from "lucide-react";
import { StatusBadge } from "@/classic/components/shared/display/status-badge";
import { cn } from "@/lib/utils";
import { Button } from "@/classic/components/ui/button";
import { Textarea } from "@/classic/components/ui/textarea";
import { ConfirmDialog } from "@/classic/components/shared/feedback/confirm-dialog";
import { useMyActions } from "@/classic/features/my-actions/provider";
import { heading } from "./review-components";
import type { BoardDecision } from "@/features/approvals/workflow";
import type { PortfolioProposal } from "@/features/portfolio/what-if";
import { Pagination } from "@/classic/components/shared/data-table/pagination";
import type { Verdict } from "@/features/approvals/portfolio-decisions";
import { ProjectStatusDialog, ProposalImpact } from "./project-status-dialog";

type Result = BoardDecision["result"];
const labels = { approved: "approve", approvedWithConditions: "approveConditional", returned: "revisionAction", rejected: "reject" } as const;

export function BoardActions({ submit }: { submit: (result: Result, comment: string) => boolean }) {
  const t = useTranslations("approvals");
  const [comment, setComment] = useState("");
  const [failed, setFailed] = useState(false);
  return (
    <section className="space-y-3">
      <label className="block space-y-2 text-sm">
        <span>{t("requiredRationale")}</span>
        <Textarea required value={comment} onChange={(event) => setComment(event.target.value)} />
      </label>
      <p className="text-muted-foreground">{t("boardHint")}</p>
      {failed && <p role="alert" className="text-danger">{t("failed")}</p>}
      {(["approved", "approvedWithConditions", "returned", "rejected"] as const).map((key) => (
        <Button key={key} className="w-full" variant={key === "approved" ? "default" : "outline"}
          disabled={!comment.trim()} onClick={() => setFailed(!submit(key, comment.trim()))}>{t(labels[key])}</Button>
      ))}
    </section>
  );
}

const pageSize = 10;

export function PortfolioDecisions() {
  const t = useTranslations("approvals");
  const fmt = useFormatter();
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
    <section className="@container mt-5 mb-4 shrink-0 rounded-lg border bg-card p-4 text-sm lg:mt-6 xl:p-6">
      <header className="space-y-1">
        <h2 className={cn(heading, "flex items-center gap-2")}>
          <span className="text-balance">{t("proposals")}</span>
          <span className="shrink-0 rounded-full bg-selected px-2 text-caption font-semibold text-primary">{pending.length}</span>
        </h2>
        <p className="text-muted-foreground">{t(pending.length ? "proposalHint" : "noneLeft")}</p>
        {message && <p role="status" className="font-medium">{message}</p>}
      </header>
      {visible.map(p => {
        const expanded = active === p;
        const impactId = "impact-" + p.id;
        return (
          <div key={p.id} className={cn("mt-3 overflow-hidden rounded-lg border", expanded && "border-selected-border")}>
            <div className={cn("flex flex-col gap-3 px-3 py-3 @sm:px-4 @4xl:flex-row @4xl:items-center", expanded ? "bg-selected" : "hover:bg-row-hover")}>
              <button type="button" className="flex min-w-0 flex-1 cursor-pointer items-center gap-3 rounded-sm text-left wrap-anywhere focus-visible:outline-2 focus-visible:outline-ring"
                aria-expanded={expanded} aria-controls={impactId} onClick={() => select(expanded ? null : p.id)}>
                <ChevronDown aria-hidden className={cn("size-4 shrink-0 text-primary", !expanded && "-rotate-90")} />
                <span className="min-w-0 space-y-1">
                  <span className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                    <span className="font-semibold">{p.projectName}</span>
                    <span className="text-caption font-medium text-primary">{p.code}</span>
                    <StatusBadge label={label(p)} tone={p.kind === "DEFER" ? "warning" : p.kind === "STOP" ? "danger" : "info"}
                      className="py-0.5 text-left whitespace-normal" />
                  </span>
                  <span className="block text-caption text-muted-foreground">
                    {t("proposed", { name: p.by, date: fmt.dateTime(new Date(p.at), { day: "2-digit", month: "2-digit", year: "numeric" }) })}
                  </span>
                </span>
              </button>
              <div className="flex flex-wrap items-center gap-2 @max-sm:grid @max-sm:grid-cols-2 @max-sm:[&>button:first-child]:col-span-2 @max-sm:[&>button]:h-10">
                <Button variant="ghost" className="text-primary hover:bg-card hover:text-primary" aria-label={t("proposal.details") + " " + p.code}
                  onClick={() => setDetails(p.id)}><Eye aria-hidden />{t("proposal.details")}</Button>
                {(["reject", "confirm"] as const).map(result => (
                  <Button key={result} variant={result === "confirm" ? "default" : "outline"}
                    className={result === "reject" ? "border-danger-border bg-card text-danger hover:bg-danger-subtle hover:text-danger" : undefined}
                    aria-label={t(result) + " " + p.code}
                    onClick={() => { select(p.id); setError(false); setDialog({ id: p.id, result }); }}>
                    {result === "confirm" ? <Check aria-hidden /> : <X aria-hidden />}{t(result)}
                  </Button>
                ))}
              </div>
            </div>
            <div id={impactId} hidden={!expanded}>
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
