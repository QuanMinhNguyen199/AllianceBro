"use client";

import { useState, type ReactNode } from "react";
import { CalendarClock, CalendarDays, CircleCheckBig, FileText, Flag, History, Info, Network, Plus, Wallet, X } from "lucide-react";
import { useLocale, useTranslations } from "@/classic/i18n";
import { Button } from "@/classic/components/ui/button";
import { DataTable, type DataTableColumn } from "@/classic/components/shared/data-table/data-table";
import { Pagination } from "@/classic/components/shared/data-table/pagination";
import { ProjectMetric, ProjectMetrics } from "./components/project-metrics";
import { StatusBadge } from "@/classic/components/shared/display/status-badge";
import { EmptyState } from "@/classic/components/shared/feedback/empty-state";
import { HeaderTabs } from "@/classic/components/header-tabs";
import { EMPTY_VALUE, formatDate, formatMoney, formatMonthYear, formatNumber, formatPercent } from "@/lib/formatters";
import { cn } from "@/lib/utils";
import type { ProjectSummary } from "@/features/projects/model";
import type { MilestoneInput, PlanSource, TaskInput } from "@/features/projects/plan-edits";
import type { ChangeEntry, CostLine, DeliveryMethod, PlanMilestone, ProjectPlan as ProjectPlanData, TaskStatus, WbsRow } from "@/features/projects/plan-model";
import { milestoneTone, taskTone } from "@/features/projects/tones";
import { BaselineCard, PlanItemForm, PlanSetupCard } from "./components/plan-edit-cards";
import { PlanGantt } from "./components/plan-gantt";
import { ProjectHeader } from "./components/project-header";

const PAGE_SIZE = 10;
const STATUS_ORDER: TaskStatus[] = ["DONE", "IN_PROGRESS", "BLOCKED", "NOT_STARTED"];
const STATUS_BAR: Record<TaskStatus, string> = {
  DONE: "bg-success",
  IN_PROGRESS: "bg-primary",
  BLOCKED: "bg-danger",
  NOT_STARTED: "bg-muted-foreground/30",
};

interface ProjectPlanProps {
  projects: ProjectSummary[];
  selected: ProjectSummary;
  onSelect: (code: string) => void;
  data: ProjectPlanData;
  // shown only with projects.plan
  writes?: PlanWrites;
  // true without projects.plan: the plan can be read but not changed
  viewOnly?: boolean;
}

// Each returns false when nothing was saved.
export interface PlanWrites {
  setup: (method: DeliveryMethod, source: PlanSource) => boolean;
  addTask: (input: TaskInput, reason: string) => boolean;
  addMilestone: (input: MilestoneInput, reason: string) => boolean;
  rebaseline: () => boolean;
  confirmBaseline: (note: string) => boolean;
}

export function ProjectPlan({ projects, selected, onSelect, data, writes, viewOnly = false }: ProjectPlanProps) {
  const t = useTranslations("projects.plan");
  const locale = useLocale();
  const money = (v: number) => formatMoney(v, "EUR", locale);
  const { kpis } = data;
  const phases = data.wbs.filter((w) => w.isPhase);
  const method = data.method ?? "WATERFALL";
  const [form, setForm] = useState<"task" | "milestone" | null>(null);
  const [tab, setTab] = useState("timeline");
  const [message, setMessage] = useState<string | null>(null);
  const done = (saved: boolean, text: string) => {
    if (saved) {
      setForm(null);
      setMessage(text);
    }
    return saved;
  };
  const toggle = (kind: "task" | "milestone") => {
    setMessage(null);
    setForm(form === kind ? null : kind);
    setTab(kind === "task" ? "wbs" : "milestones");
  };

  const content = (
    <div className="@container flex min-w-0 flex-col gap-4 lg:gap-5">
      <ProjectHeader
        title={t("title")}
        projects={projects}
        selected={selected}
        onSelect={onSelect}
        details={t("context", { businessCase: data.businessCase, pm: data.projectManager ?? t("pmNotAssigned"), status: t(`planStatus.${data.status}`) })}
        method={data.method ? t("methodLabel", { method: t(`method.${data.method}`) }) : undefined}
        actions={writes && data.status !== "NOT_STARTED" && (
          <>
            <Button className="h-control" variant={form === "task" ? "outline" : "default"} onClick={() => toggle("task")}>
              {form === "task" ? <X aria-hidden /> : <Plus aria-hidden />}
              {form === "task" ? t("edit.closeForm") : t("edit.addTask")}
            </Button>
            <Button className="h-control bg-card" variant="outline" onClick={() => toggle("milestone")}>
              {form === "milestone" ? <X aria-hidden /> : <Plus aria-hidden />}
              {form === "milestone" ? t("edit.closeForm") : t("edit.addMilestone")}
            </Button>
          </>
        )}
      />
      {viewOnly && (
        <div role="status" className="flex items-start gap-2 rounded-lg border border-info-border bg-info-subtle px-4 py-3 text-body text-info">
          <Info className="mt-0.5 size-4 shrink-0" aria-hidden />
          {t("viewOnly")}
        </div>
      )}

      {message && (
        <p role="status" className="rounded-lg border border-success-border bg-success-subtle px-4 py-3 text-body text-success">
          {message}
        </p>
      )}
      {data.status === "NOT_STARTED" ? (
        <>
          <div role="status" className="flex items-start gap-2 rounded-lg border border-info-border bg-info-subtle px-4 py-3 text-body text-info">
            <Info className="mt-0.5 size-4 shrink-0" aria-hidden />
            {t("notSetUp")}
          </div>
          {writes && <PlanSetupCard onSave={(m, src) => done(writes.setup(m, src), t("edit.setupDone"))} />}
        </>
      ) : (
        <>
          {writes && form && (
            <PlanItemForm
              key={form}
              kind={form}
              plan={data}
              onSaveTask={(input, reason) => done(writes.addTask(input, reason), t("edit.taskAdded"))}
              onSaveMilestone={(input, reason) => done(writes.addMilestone(input, reason), t("edit.milestoneAdded"))}
              onCancel={() => setForm(null)}
            />
          )}
          {writes && (
            <BaselineCard
              key={data.status}
              plan={data}
              onConfirm={(note) => done(writes.confirmBaseline(note), t("edit.baselineDone"))}
              onRebaseline={() => done(writes.rebaseline(), t("edit.rebaselineStarted"))}
            />
          )}
          {tab === "timeline" && (
            <>
              <ProjectMetrics>
                <ProjectMetric
                  icon={CircleCheckBig}
                  tone="success"
                  label={t("kpiProgress")}
                  value={formatPercent(kpis.progress, "ratio", locale, 0)}
                  hint={[t("kpiProgressHint", { done: kpis.tasksDone, total: kpis.tasksTotal }), kpis.tasksBlocked > 0 ? t("kpiBlocked", { count: kpis.tasksBlocked }) : null]
                    .filter(Boolean)
                    .join(" · ")}
                />
                <ProjectMetric
                  icon={Flag}
                  tone="review"
                  label={t("kpiMilestones")}
                  value={`${kpis.milestonesAchieved} / ${kpis.milestonesTotal}`}
                  hint={t("kpiMilestonesHint", { count: kpis.milestonesOverdue })}
                />
                <ProjectMetric
                  icon={CalendarClock}
                  tone="warning"
                  label={t("kpiVariance")}
                  value={
                    kpis.finishVarianceDays === null
                      ? t("noBaseline")
                      : t("varianceDays", { days: Math.abs(kpis.finishVarianceDays), sign: kpis.finishVarianceDays > 0 ? "+" : kpis.finishVarianceDays < 0 ? "-" : "" })
                  }
                  hint={
                    kpis.finishVarianceDays === null || !kpis.forecastFinish || !kpis.baselineFinish
                      ? t("kpiVarianceHintNone", { count: kpis.overdueItems })
                      : t("kpiVarianceHint", {
                          forecast: formatDate(kpis.forecastFinish, locale),
                          baseline: formatDate(kpis.baselineFinish, locale),
                          count: kpis.overdueItems,
                        })
                  }
                />
                <ProjectMetric
                  icon={Wallet}
                  tone="info"
                  label={t("kpiBudget")}
                  value={formatPercent(kpis.budgetConsumed, "ratio", locale, 0)}
                  hint={t("kpiBudgetHint", { spent: money(kpis.spent), budget: money(data.allocatedBudget), elapsed: formatPercent(kpis.elapsed, "ratio", locale, 0) })}
                />
              </ProjectMetrics>

              <Card
                title={t(`timelineTitle.${method}`)}
                hint={t("timelineHint", { count: phases.length, date: formatDate(data.timeline.end, locale) })}
              >
                <PlanGantt start={data.timeline.start} end={data.timeline.end} today={data.timeline.today} phases={phases} milestones={data.milestones} />
              </Card>

              <div className="grid gap-4 @min-[54rem]:grid-cols-3">
                <Card title={t("progressByPhase")} hint={t("progressByPhaseHint")}>
                  {phases.length === 0 ? (
                    <p className="text-body text-ink-secondary">{t("noPhases")}</p>
                  ) : (
                    <ul className="flex flex-col gap-2">
                      {phases.map((p) => (
                        <li key={p.id} className="flex flex-col gap-1">
                          <span className="flex justify-between text-sm">
                            <span className="mr-2 wrap-anywhere">{p.name}</span>
                            <span className="tabular-nums text-ink-secondary">{formatPercent(p.progress, "ratio", locale, 0)}</span>
                          </span>
                          <ProgressBar value={p.progress} />
                        </li>
                      ))}
                    </ul>
                  )}
                </Card>
                <WorkStatusCard counts={data.workStatus} />
                <Card title={t("outlook")} hint={t("outlookHint")}>
                  <p className="text-section font-semibold tabular-nums">{money(data.outlook.estimateAtCompletion)}</p>
                  <p className="-mt-2 text-caption text-ink-secondary">{t("eac")}</p>
                  <dl className="grid grid-cols-[1fr_auto] gap-x-3 gap-y-2 text-sm">
                    <dt className="text-ink-secondary">{t("actualCost")}</dt>
                    <dd className="text-right tabular-nums">{money(data.outlook.actual)}</dd>
                    <dt className="text-ink-secondary">{t("remaining")}</dt>
                    <dd className="text-right tabular-nums">{money(data.outlook.remaining)}</dd>
                    <dt className="text-ink-secondary">{t("allocated")}</dt>
                    <dd className="text-right tabular-nums">{money(data.outlook.allocated)}</dd>
                  </dl>
                  <p className={cn("text-caption", data.outlook.over > 0 ? "text-danger" : "text-ink-secondary")}>
                    {data.outlook.over > 0 ? t("outlookOver", { amount: money(data.outlook.over) }) : t("outlookHeadroom", { amount: money(-data.outlook.over) })}
                  </p>
                </Card>
              </div>
              <CostLines data={data} />
            </>
          )}
          {tab === "wbs" && <WbsTab rows={data.wbs} />}
          {tab === "milestones" && <MilestonesTab rows={data.milestones} />}
          {tab === "source" && <SourceTab data={data} code={selected.code} />}
          {tab === "changes" && <ChangesTab rows={data.changes} />}
        </>
      )}
    </div>
  );

  if (data.status === "NOT_STARTED") return content;
  return (
    <HeaderTabs
      label={t("title")}
      tabs={[
        { value: "timeline", label: t("tabTimeline"), icon: CalendarDays },
        { value: "wbs", label: t("tabWbs"), icon: Network },
        { value: "milestones", label: t("tabMilestones"), icon: Flag, count: data.milestones.length },
        { value: "source", label: t("tabSource"), icon: FileText },
        { value: "changes", label: t("tabChanges"), icon: History },
      ]}
      value={tab}
      onChange={value => {
        setTab(value);
        document.getElementById("main-content")?.scrollTo({ top: 0 });
      }}
    >
      {content}
    </HeaderTabs>
  );
}

function WorkStatusCard({ counts }: { counts: Record<TaskStatus, number> }) {
  const t = useTranslations("projects");
  const total = STATUS_ORDER.reduce((s, k) => s + counts[k], 0);
  return (
    <Card title={t("plan.workStatus")} hint={t("plan.workStatusHint")}>
      {total === 0 ? (
        <p className="text-body text-ink-secondary">{t("plan.noTasks")}</p>
      ) : (
        <>
          <p className="text-section font-semibold tabular-nums">{total}</p>
          <div className="flex h-3 overflow-hidden rounded-full bg-muted" aria-hidden>
            {STATUS_ORDER.map((k) => (counts[k] > 0 ? <div key={k} className={STATUS_BAR[k]} style={{ width: `${(counts[k] / total) * 100}%` }} /> : null))}
          </div>
          <ul className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
            {STATUS_ORDER.map((k) => (
              <li key={k} className="inline-flex items-center gap-2">
                <span className={cn("size-2.5 shrink-0 rounded-sm", STATUS_BAR[k])} aria-hidden />
                {t(`taskStatus.${k}`)} <span className="ml-auto font-semibold tabular-nums">{counts[k]}</span>
              </li>
            ))}
          </ul>
        </>
      )}
    </Card>
  );
}

// Keep values paired with their column labels when the table becomes a stacked list.
function PlanTable<T>({ columns, ...props }: React.ComponentProps<typeof DataTable<T>>) {
  return (
    <DataTable<T>
      {...props}
      columns={columns.map(column => ({
        ...column,
        className: cn("whitespace-normal wrap-anywhere", column.className),
        cell: row => (
          <>
            <span className="text-left text-caption text-muted-foreground @4xl:hidden">{column.header}</span>
            <div className="min-w-0 @max-4xl:text-right">{column.cell(row)}</div>
          </>
        ),
      }))}
      className="tabular-nums [&_tr:has([data-phase=true])]:bg-accent/40 [&_tr>*]:px-2 @min-[65rem]:[&_tr>*]:px-3 [&_td]:py-3 @max-4xl:[&_thead]:sr-only
        @max-4xl:[&_tbody_tr]:grid @max-4xl:[&_tbody_tr]:h-auto @max-4xl:[&_tbody_tr]:gap-2 @max-4xl:[&_tbody_tr]:py-4
        @max-4xl:[&_td]:grid @max-4xl:[&_td]:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] @max-4xl:[&_td]:items-center @max-4xl:[&_td]:gap-2 @max-4xl:[&_tr_td]:p-0"
    />
  );
}

function WbsTab({ rows }: { rows: WbsRow[] }) {
  const t = useTranslations("projects");
  const locale = useLocale();
  const [page, setPage] = useState(1);
  const phases = rows.filter((r) => r.isPhase).length;
  const tasks = rows.filter((r) => !r.isPhase);
  const days = formatNumber(tasks.reduce((s, r) => s + r.effortDays, 0), locale);
  const range = (r: WbsRow, from: string | null, to: string | null) => {
    if (!from) return EMPTY_VALUE;
    const fmt = (d: string) => (r.isPhase ? formatMonthYear(d, locale) : formatDate(d, locale));
    return `${fmt(from)} – ${to ? fmt(to) : "…"}`;
  };

  const columns: DataTableColumn<WbsRow>[] = [
    { id: "wbs", header: t("plan.colWbs"), cell: (r) => <span data-phase={r.isPhase} className={r.isPhase ? "font-semibold" : "text-ink-secondary"}>{r.wbs}</span> },
    { id: "name", header: t("plan.colTask"), cell: (r) => <span className={r.isPhase ? "font-semibold text-primary" : "@4xl:pl-3"}>{r.name}</span> },
    { id: "assignee", header: t("plan.colAssignee"), cell: (r) => r.assignee ?? EMPTY_VALUE },
    { id: "planned", header: t("plan.colPlanned"), cell: (r) => range(r, r.plannedStart, r.plannedEnd) },
    { id: "actual", header: t("plan.colActual"), cell: (r) => range(r, r.actualStart, r.actualEnd) },
    { id: "effort", header: t("plan.colEffort"), cell: (r) => formatNumber(r.effortDays, locale, 1), align: "right" },
    { id: "status", header: t("plan.colStatus"), cell: (r) => <StatusBadge label={t(`taskStatus.${r.status}`)} tone={taskTone[r.status]} /> },
    {
      id: "progress",
      header: t("plan.colProgress"),
      cell: (r) => (
        <div className="flex min-w-24 items-center gap-2">
          <ProgressBar value={r.progress} />
          <span className="shrink-0 text-caption whitespace-nowrap tabular-nums">{formatPercent(r.progress, "ratio", locale, 0)}</span>
        </div>
      ),
    },
  ];

  return (
    <Card title={t("plan.wbsTitle")} hint={t("plan.wbsHint", { phases, tasks: tasks.length, days })}>
      <PlanTable
        caption={t("plan.wbsTitle")}
        columns={columns}
        rows={rows.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)}
        getRowId={(r) => r.id}
        empty={<EmptyState description={t("plan.wbsEmpty")} />}
      />
      {rows.length > PAGE_SIZE && <Pagination page={page} pageSize={PAGE_SIZE} total={rows.length} onPageChange={setPage} />}
    </Card>
  );
}

function MilestonesTab({ rows }: { rows: PlanMilestone[] }) {
  const t = useTranslations("projects");
  const locale = useLocale();
  const [page, setPage] = useState(1);
  const sorted = [...rows].sort((a, b) => a.targetDate.localeCompare(b.targetDate));
  const columns: DataTableColumn<PlanMilestone>[] = [
    { id: "name", header: t("plan.colMilestone"), cell: (r) => r.name },
    { id: "target", header: t("plan.colTarget"), cell: (r) => formatDate(r.targetDate, locale) },
    { id: "status", header: t("plan.colStatus"), cell: (r) => <StatusBadge label={t(`milestoneStatus.${r.status}`)} tone={milestoneTone[r.status]} /> },
    {
      id: "vsToday",
      header: t("plan.colVsToday"),
      cell: (r) =>
        r.status === "ACHIEVED" ? (
          t("plan.achievedOn", { date: formatDate(r.actualDate ?? r.targetDate, locale) })
        ) : r.daysLate !== null && r.daysLate > 0 ? (
          <span className="text-danger">{t("plan.daysLate", { count: r.daysLate })}</span>
        ) : (
          t("plan.daysToGo", { count: Math.abs(r.daysLate ?? 0) })
        ),
    },
  ];

  return (
    <Card title={t("plan.milestonesTitle")} hint={t("plan.milestonesHint", { count: rows.length })}>
      <PlanTable
        caption={t("plan.milestonesTitle")}
        columns={columns}
        rows={sorted.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)}
        getRowId={(r) => r.id}
        empty={<EmptyState description={t("plan.milestonesEmpty")} />}
      />
      {rows.length > PAGE_SIZE && <Pagination page={page} pageSize={PAGE_SIZE} total={rows.length} onPageChange={setPage} />}
    </Card>
  );
}

function SourceTab({ data, code }: { data: ProjectPlanData; code: string }) {
  const t = useTranslations("projects.plan");
  const locale = useLocale();
  type Row = ProjectPlanData["sourcePhases"][number];
  const columns: DataTableColumn<Row>[] = [
    { id: "name", header: t("colPhase"), cell: (r) => r.name },
    { id: "order", header: t("colOrder"), cell: (r) => r.order, align: "right" },
    { id: "start", header: t("colStart"), cell: (r) => formatDate(r.start, locale) },
    { id: "end", header: t("colEnd"), cell: (r) => formatDate(r.end, locale) },
    { id: "milestone", header: t("colIsMilestone"), cell: (r) => t(r.milestone ? "yes" : "no") },
  ];
  return (
    <Card title={t("sourceTitle")} hint={t("sourceHint", { code })}>
      <PlanTable
        caption={t("sourceTitle")}
        columns={columns}
        rows={[...data.sourcePhases].sort((a, b) => a.order - b.order)}
        getRowId={(r) => r.id}
        empty={<EmptyState description={t("sourceEmpty")} />}
      />
    </Card>
  );
}

function ChangesTab({ rows }: { rows: ChangeEntry[] }) {
  const t = useTranslations("projects.plan");
  const locale = useLocale();
  const columns: DataTableColumn<ChangeEntry>[] = [
    { id: "entry", header: t("colEntry"), cell: (r) => t(`entry.${r.kind}`) },
    { id: "method", header: t("colMethod"), cell: (r) => (r.method ? t(`method.${r.method}`) : EMPTY_VALUE) },
    { id: "confirmed", header: t("colConfirmed"), cell: (r) => formatDate(r.confirmedAt, locale) },
    { id: "what", header: t("colWhat"), cell: (r) => r.whatChanged },
    { id: "reason", header: t("colReason"), cell: (r) => r.reason },
    {
      id: "status",
      header: t("colStatus"),
      cell: (r) => <StatusBadge label={t(`changeStatus.${r.status}`)} tone={r.status === "CONFIRMED" ? "success" : r.status === "SUPERSEDED" ? "neutral" : "info"} />,
    },
  ];
  return (
    <Card title={t("changesTitle")} hint={t("changesHint")}>
      <PlanTable caption={t("changesTitle")} columns={columns} rows={rows} getRowId={(r) => r.id} empty={<EmptyState description={t("changesEmpty")} />} />
    </Card>
  );
}

function CostLines({ data }: { data: ProjectPlanData }) {
  const t = useTranslations("projects.plan");
  const locale = useLocale();
  const money = (v: number) => formatMoney(v, "EUR", locale);
  const columns: DataTableColumn<CostLine>[] = [
    { id: "category", header: t("colCategory"), cell: (r) => r.category },
    { id: "description", header: t("colDescription"), cell: (r) => r.description },
    { id: "type", header: t("colType"), cell: (r) => t(r.recurring ? "recurring" : "oneTime") },
    {
      id: "period",
      header: t("colPeriod"),
      cell: (r) => (r.to ? t("periodTo", { from: formatMonthYear(r.from, locale), to: formatMonthYear(r.to, locale) }) : formatMonthYear(r.from, locale)),
    },
    { id: "amount", header: t("colAmount"), cell: (r) => money(r.amount), align: "right" },
  ];
  return (
    <Card title={t("costTitle")} hint={t("costHint")}>
      <p className="text-body text-ink-secondary">
        {t("costSummary", { budget: money(data.allocatedBudget), costCenter: data.costCenter ?? t("notSet"), lines: money(data.costLinesTotal) })}
      </p>
      <PlanTable
        caption={t("costTitle")}
        columns={columns}
        rows={[...data.costLines].sort((a, b) => b.amount - a.amount)}
        getRowId={(r) => r.id}
        empty={<EmptyState description={t("costEmpty")} />}
      />
      {data.costLines.length > 0 && (
        <p className="text-right text-body font-semibold tabular-nums">
          {t("total")}: {money(data.costLinesTotal)}
        </p>
      )}
      {data.sharedCostLines.count > 0 && (
        <p className="text-caption text-ink-secondary">{t("sharedLines", { count: data.sharedCostLines.count, amount: money(data.sharedCostLines.amount) })}</p>
      )}
    </Card>
  );
}

function ProgressBar({ value }: { value: number }) {
  return (
    <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted" aria-hidden>
      <div className="h-full bg-primary" style={{ width: `${Math.max(0, Math.min(1, value)) * 100}%` }} />
    </div>
  );
}

function Card({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  return (
    <section className="@container flex min-w-0 flex-col gap-4 rounded-lg border bg-card p-4 xl:p-5">
      <div>
        <h2 className="text-card-title font-semibold">{title}</h2>
        {hint && <p className="mt-1 text-caption text-ink-secondary">{hint}</p>}
      </div>
      {children}
    </section>
  );
}
