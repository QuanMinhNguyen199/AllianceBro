"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowRight, ChartNoAxesCombined, Users, Wallet } from "lucide-react";
import { useFormatter, useTranslations } from "@/classic/i18n";
import { Button } from "@/classic/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/classic/components/ui/dialog";
import { useMe } from "@/lib/me";
import { can } from "@/lib/permissions";
import { demoPortfolioDashboard } from "@/features/portfolio/dashboard-demo";
import type { PortfolioProposal } from "@/features/portfolio/what-if";
import { buildDemoPlan, applyPlanChanges } from "@/features/projects/plan-demo";
import { buildDemoRisks } from "@/features/projects/risk-demo";
import { buildDemoResources } from "@/features/projects/resource-demo";
import { buildDemoStatus, buildDemoSuggestion, applyStatusWrites } from "@/features/projects/status-demo";
import { usePlanChanges, useRaidChanges, useStatusReports } from "@/features/projects/mutations";
import { overviewUrl } from "@/features/approvals/portfolio-decisions";

type Props = { proposal: PortfolioProposal };

function useProjectSnapshot(code: string) {
  const { reports } = useStatusReports();
  const project = demoPortfolioDashboard.projects.find(p => p.code === code)!;
  const status = applyStatusWrites(buildDemoStatus(code), buildDemoSuggestion(code),
    (reports ?? []).filter(r => r.code === code), []);
  return { project, status, plan: buildDemoPlan(code) };
}

export function ProposalImpact({ proposal }: Props) {
  const { code, kind, target, note, impact: { costEur, scheduleDays: days, fteFreed } } = proposal;
  const { project, status, plan } = useProjectSnapshot(code);
  const t = useTranslations("approvals.proposal");
  const fmt = useFormatter();
  const eur = (value: number) => fmt.number(value, { style: "currency", currency: "EUR", currencyDisplay: "code", maximumFractionDigits: 0 });
  const health = status.latest?.rag.overall;
  const budget = kind === "STOP" ? Math.abs(costEur) : kind === "SWITCH" ? project.budget : Math.max(0, project.budget - project.spent);
  const strong = (value: ReactNode) => <strong className="font-semibold text-foreground tabular-nums">{value}</strong>;
  const impacts = [
    {
      icon: Wallet,
      title: t("budget"),
      content: t.rich(`budget${kind}`, { amount: eur(budget), spent: eur(project.spent), days, target: target ?? "", strong }),
      extra: kind !== "STOP" && costEur !== 0 && t.rich("extra", { amount: eur(costEur), strong }),
    },
    { icon: Users, title: t("staffing"), content: t.rich(`people${kind}`, { fte: fmt.number(fteFreed), strong }) },
    { icon: ChartNoAxesCombined, title: t("operations"), content: t.rich(`run${kind}`, { days, amount: eur(project.benefitsPerYear), strong }) },
  ];
  const healthColor = { GREEN: "text-success", AMBER: "text-warning", RED: "text-danger" };
  return (
    <div className="space-y-4 p-3 wrap-anywhere @sm:p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-semibold">{t("impact")}</h3>
        <div className="flex flex-wrap items-center gap-x-2 text-caption text-muted-foreground">
          {t("status")}
          {health ? (
            <span className={"inline-flex items-center gap-1.5 font-medium " + healthColor[health]}>
              <span className="size-2 rounded-full bg-current" />{t(health)}
            </span>
          ) : t("noReport")}
        </div>
      </div>
      <dl className="grid gap-y-4 @3xl:grid-cols-3 @3xl:divide-x">
        {impacts.map(({ icon: Icon, title, content, extra }) => (
          <div key={title} className="space-y-1.5 @3xl:px-5 @3xl:first:pl-0 @3xl:last:pr-0">
            <dt className="flex items-center gap-2 font-medium text-primary"><Icon aria-hidden className="size-4" />{title}</dt>
            <dd className="text-ink-secondary">{content}{extra && <p>{extra}</p>}</dd>
          </div>
        ))}
      </dl>
      <dl className="grid gap-x-6 gap-y-3 border-t pt-3 text-caption @3xl:grid-cols-2">
        <div>
          <dt className="mb-0.5 text-muted-foreground @3xl:mr-2 @3xl:inline">{t("case")}</dt>
          <dd className="font-medium @3xl:inline">{plan.businessCase}</dd>
        </div>
        {note.trim() && (
          <div className="min-w-0">
            <dt className="mb-0.5 text-muted-foreground @3xl:mr-2 @3xl:inline">{t("note")}</dt>
            <dd className="font-medium whitespace-pre-wrap @3xl:inline">{note}</dd>
          </div>
        )}
      </dl>
    </div>
  );
}

export function ProjectStatusDialog({ proposal, onClose }: Props & { onClose: () => void }) {
  const { code, projectName, portfolio, id } = proposal;
  const t = useTranslations("approvals.proposal");
  const { data: me } = useMe();
  const fmt = useFormatter();
  const date = (iso: string) => fmt.dateTime(new Date(iso), { dateStyle: "medium" });
  const { project, status: { latest, benefits }, plan } = useProjectSnapshot(code);
  const { changesByProject: plans } = usePlanChanges();
  const { changesByProject: risks } = useRaidChanges();
  const { milestones } = applyPlanChanges(plan, code, plans?.[code]);
  const upcoming = milestones.filter(m => m.status !== "ACHIEVED").sort((a, b) => a.targetDate.localeCompare(b.targetDate));
  const open = buildDemoRisks(code, risks?.[code]).items.filter(r => r.status !== "CLOSED");
  const high = open.filter(r => r.severity === "HIGH" || r.severity === "CRITICAL");
  const today = new Date().toISOString().slice(0, 10);
  const people = [...new Set(buildDemoResources(code, "FULL").bookings
    .filter(b => b.status === "CONFIRMED" && (!b.until || b.until >= today)).map(b => b.person))];
  const { budget, spent, elapsed, end } = project;
  const forecast = latest?.cost.estimateAtCompletion ?? project.forecast;
  const finance = { budget, spent, forecast, remaining: Math.max(0, budget - spent) };
  const title = "mb-1.5 font-semibold";
  return (
    <Dialog open onOpenChange={open => { if (!open) onClose(); }}>
      <DialogContent className="flex max-h-[90dvh] flex-col gap-0 overflow-hidden p-0 text-sm sm:max-w-2xl">
        <DialogHeader className="border-b p-5 pr-10 text-left">
          <DialogTitle className="leading-snug">{t("title")} · {code} · {projectName}</DialogTitle>
          <DialogDescription>{id} · {portfolio} · {plan.businessCase}</DialogDescription>
        </DialogHeader>
        <div className="min-h-0 space-y-4 overflow-y-auto p-5 wrap-anywhere">
          <section>
            <h3 className={title}>{t("finance")}</h3>
            <dl className="grid grid-cols-2 gap-3 rounded-md bg-selected px-4 py-3 sm:grid-cols-4">
              {Object.entries(finance).map(([key, value]) => (
                <div key={key}>
                  <dt className="text-caption text-muted-foreground">{t(key as keyof typeof finance)}</dt>
                  <dd className={"font-semibold tabular-nums " + (key === "forecast" && forecast > budget * 1.05 ? "text-danger" : "")}>
                    {fmt.number(value)}{key === "spent" && budget > 0 && " (" + fmt.number(spent / budget, { style: "percent" }) + ")"}
                  </dd>
                </div>
              ))}
            </dl>
          </section>
          <section>
            <h3 className={title}>{t("progress")}</h3>
            <p>{t("schedule", { elapsed: fmt.number(elapsed, { style: "percent" }),
              planned: latest ? latest.progress.planned + "%" : "—", actual: latest ? latest.progress.actual + "%" : "—",
              end: end ? date(end) : "—" })}</p>
          </section>
          <section>
            <h3 className={title}>{t("milestones", { done: milestones.length - upcoming.length, total: milestones.length })}</h3>
            {upcoming.length ? <ul>{upcoming.slice(0, 5).map(m => (
              <li key={m.id}>{m.name} · {date(m.targetDate)} {m.targetDate < today && <span className="text-danger">{t("late")}</span>}</li>
            ))}</ul> : "—"}
          </section>
          <section>
            <h3 className={title}>{t("raid", { count: open.length })}</h3>
            {high.length ? <ul>{high.slice(0, 5).map(r => (
              <li key={r.id}><span className="font-medium text-danger">{t(r.severity === "HIGH" ? "HIGH" : "CRITICAL")}</span> · {r.title}</li>
            ))}</ul> : t("noHigh")}
          </section>
          <section>
            <h3 className={title}>{t("people")} ({people.length})</h3>
            <p>{people.join(", ") || "—"}</p>
          </section>
          <section>
            <h3 className={title}>{t("latest")}</h3>
            {latest ? <><p className="font-medium">{latest.rag.overall && t(latest.rag.overall)} · {date(latest.publishedAt)}</p>
              <p className="whitespace-pre-wrap">{latest.summary}</p></> : t("noReport")}
          </section>
          <section>
            <h3 className={title}>{t("benefits")}</h3>
            {benefits.length ? <ul>{benefits.map(b => <li key={b.id}>{b.name} · {b.target === null ? "—" : fmt.number(b.target) + " " + b.unit}</li>)}</ul> : t("noBenefit")}
          </section>
        </div>
        <DialogFooter className="m-0 border-t p-4">
          <Button variant="outline" onClick={onClose}>{t("close")}</Button>
          {can(me, "projects.read") && <Button asChild><Link href={overviewUrl(code)}>{t("overview")}<ArrowRight /></Link></Button>}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
