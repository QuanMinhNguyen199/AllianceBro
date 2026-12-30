"use client";

import { useState, type ReactNode } from "react";
import { ArrowDown, ArrowUp, Check, Circle, FilePenLine, History, LayoutDashboard, Minus, Plus, Target, TriangleAlert, Wallet, X, type LucideIcon } from "lucide-react";
import { useLocale, useTranslations } from "@/classic/i18n";
import { DataTable, type DataTableColumn } from "@/classic/components/shared/data-table/data-table";
import { Pagination } from "@/classic/components/shared/data-table/pagination";
import { StatusBadge } from "@/classic/components/shared/display/status-badge";
import { EmptyState } from "@/classic/components/shared/feedback/empty-state";
import { Button } from "@/classic/components/ui/button";
import { Input } from "@/classic/components/ui/input";
import { HeaderTabs } from "@/classic/components/header-tabs";
import { EMPTY_VALUE, formatDate, formatMoney, formatNumber, formatPercent } from "@/lib/formatters";
import { cn } from "@/lib/utils";
import type { ProjectSummary, Rag } from "@/features/projects/model";
import {
  ragDimensions,
  type BenefitKpi,
  type InvestmentCostItem,
  type InvestmentProjectRow,
  type ProjectStatus,
  type RagChange,
  type ReportHistoryRow,
} from "@/features/projects/status-model";
import { ragTone } from "@/features/projects/tones";
import { ProjectHeader } from "./components/project-header";
import { BudgetChangeButton, type BudgetChangeAccess } from "./components/budget-change-button";
import { StatusReportFormCard } from "./components/status-report-form-card";
import { parseActual, type OpenBlock, type ReportForm, type ReportSuggestion } from "@/features/projects/status-report-form";

const PAGE_SIZE = 10;

const reportTable = cn(
  "tabular-nums [&_tr>*]:px-3 [&_th]:whitespace-normal [&_td]:py-2.5 [&_td]:wrap-anywhere",
  "[&_tr>*:first-child]:sticky [&_tr>*:first-child]:left-0 [&_tr>*:first-child]:z-10",
  "[&_tr>*:first-child]:w-44 [&_tr>*:first-child]:min-w-32 @max-lg:[&_tr>*:first-child]:w-28 @max-lg:[&_tr>*:first-child]:min-w-28",
  "[&_th:first-child]:bg-accent [&_td:first-child]:bg-card [&_tr:hover>td:first-child]:bg-row-hover",
  "@max-[64rem]:[&_tr>*:first-child]:shadow-[1px_0_var(--border)]",
);

function usePeriodLabel() {
  const t = useTranslations("projects.status");
  return (period: string) => period.replace(/^Week (\d+)$/, (_, week) => t("week", { week }));
}

const RAG_ICON = { GREEN: Check, AMBER: TriangleAlert, RED: X, NONE: Minus };

// Full class strings per RAG so Tailwind detects them.
const RAG_CELL: Record<Rag | "NONE", string> = {
  RED: "border-danger-border bg-danger-subtle text-danger",
  AMBER: "border-warning-border bg-warning-subtle text-warning",
  GREEN: "border-success-border bg-success-subtle text-success",
  NONE: "border-border bg-muted text-muted-foreground",
};

const CHANGE_ICON: Record<RagChange, LucideIcon | null> = { FIRST: null, BETTER: ArrowUp, WORSE: ArrowDown, SAME: Circle };

export interface StatusReportWrites {
  suggestion: ReportSuggestion;
  draft: ReportForm | null;
  block: OpenBlock;
  // each returns false when nothing was saved
  saveReport: (form: ReportForm, status: "DRAFT" | "PUBLISHED") => boolean;
  saveBenefit: (benefit: BenefitKpi, actual: number, note: string) => boolean;
}

interface StatusReportsProps {
  projects: ProjectSummary[];
  selected: ProjectSummary;
  onSelect: (code: string) => void;
  data: ProjectStatus;
  // undefined for read-only users
  writes?: StatusReportWrites;
  // undefined when the user cannot request a budget change
  budgetChange?: BudgetChangeAccess;
}

export function StatusReports({ projects, selected, onSelect, data, writes, budgetChange }: StatusReportsProps) {
  const t = useTranslations("projects.status");
  const [tab, setTab] = useState("overview");
  const [formOpen, setFormOpen] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  function toggleForm() {
    if (formOpen) return setFormOpen(false);
    if (writes?.block) return setMessage({ ok: false, text: t(writes.block === "closed" ? "report.blockedClosed" : "report.blockedPublished") });
    setMessage(null);
    setFormOpen(true);
  }

  function saveReport(form: ReportForm, status: "DRAFT" | "PUBLISHED") {
    if (!writes?.saveReport(form, status)) return false;
    setFormOpen(false);
    setMessage({ ok: true, text: status === "PUBLISHED" ? t("report.published", { code: selected.code }) : t("report.draftSaved") });
    return true;
  }

  return (
    <HeaderTabs
      label={t("title")}
      tabs={[
        { value: "overview", label: t("tabOverview"), icon: LayoutDashboard },
        { value: "history", label: t("tabHistory"), icon: History, count: data.history.length },
        { value: "investment", label: t("tabInvestment"), icon: Wallet },
        { value: "benefits", label: t("tabBenefits"), icon: Target },
      ]}
      value={tab}
      onChange={(next) => {
        setTab(next);
        document.getElementById("main-content")?.scrollTo({ top: 0 });
      }}
    >
      <div className="@container flex min-w-0 flex-col gap-4 lg:gap-5">
        <ProjectHeader
          title={t("title")}
          projects={projects}
          selected={selected}
          onSelect={onSelect}
          details={<ReportInfo data={data} />}
          actions={
            <>
              {budgetChange && (
                <div className="[&_button]:h-control [&_button]:bg-card [&_span]:rounded-lg [&_span]:border [&_span]:bg-card [&_span]:px-3 [&_span]:py-2">
                  <BudgetChangeButton access={budgetChange} />
                </div>
              )}
              {writes && (
                <Button variant={formOpen ? "outline" : "default"} className="h-control px-4" onClick={toggleForm}>
                  {formOpen ? <X aria-hidden /> : writes.draft ? <FilePenLine aria-hidden /> : <Plus aria-hidden />}
                  {formOpen ? t("report.closeForm") : writes.draft ? t("report.continueDraft") : t("report.newReport")}
                </Button>
              )}
            </>
          }
        />
        {message && (
          <p
            role="status"
            className={cn(
              "rounded-lg border px-4 py-3 text-body",
              message.ok ? "border-success-border bg-success-subtle text-success" : "border-warning-border bg-warning-subtle text-warning",
            )}
          >
            {message.text}
          </p>
        )}
        {writes && formOpen && (
          <StatusReportFormCard code={selected.code} suggestion={writes.suggestion} draft={writes.draft} onSave={saveReport} onCancel={() => setFormOpen(false)} />
        )}
        {tab === "overview" && <OverviewTab data={data} />}
        {tab === "history" && <HistoryTab history={data.history} />}
        {tab === "investment" && <InvestmentTab data={data} code={selected.code} />}
        {tab === "benefits" && (
          <BenefitsTab benefits={data.benefits} onSave={writes?.saveBenefit} closed={selected.lifecycle === "CLOSED"} />
        )}
      </div>
    </HeaderTabs>
  );
}

function ReportInfo({ data }: { data: ProjectStatus }) {
  const t = useTranslations("projects");
  const locale = useLocale();
  const periodLabel = usePeriodLabel();
  const { latest } = data;
  if (!latest) return data.hasDraft ? <span>{t("status.draftInProgress")}</span> : null;

  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t pt-2">
      <h2 className="font-semibold text-foreground">
        {t("status.latest", { period: periodLabel(latest.period) })}
      </h2>
      <p className="text-caption text-ink-secondary">
        {t("status.meta", {
          date: formatDate(latest.publishedAt, locale),
          from: formatDate(latest.periodStart, locale),
          to: formatDate(latest.periodEnd, locale),
          count: data.publishedCount,
        })}
        {data.hasDraft && ` · ${t("status.draftInProgress")}`}
      </p>
      <ChangeLine change={latest.change.overall} label={t(`status.trend.${latest.change.overall}`)} />
    </div>
  );
}

function OverviewTab({ data }: { data: ProjectStatus }) {
  const t = useTranslations("projects");
  const locale = useLocale();
  const money = (v: number) => formatMoney(v, "EUR", locale);
  const pct = (v: number) => formatPercent(v, "percent", locale, 0);
  const { latest } = data;

  return (
    <div className="flex flex-col gap-4">
      {!latest ? (
        <Card>
          <EmptyState description={t("status.emptyOverview")} />
        </Card>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 @lg:grid-cols-3 @min-[60rem]:grid-cols-6">
            {ragDimensions.map((d) => {
              const rag = latest.rag[d];
              return (
                <div key={d} className="flex min-w-0 flex-col items-start gap-2 rounded-lg border bg-card p-3 @lg:p-4">
                  <span className="text-body font-medium">{t(`dimension.${d}`)}</span>
                  <StatusBadge label={rag ? t(`rag.${rag}`) : t("status.notAssessed")} tone={rag ? ragTone[rag] : "neutral"} />
                  <ChangeLine change={latest.change[d]} label={t(`status.change.${latest.change[d]}`)} compact />
                </div>
              );
            })}
          </div>

          <div className="grid gap-4 @min-[58rem]:grid-cols-3">
            <Card title={t("status.progressTitle")}>
              <Bar label={t("status.planned", { value: pct(latest.progress.planned) })} value={latest.progress.planned} className="bg-muted-foreground" />
              <Bar label={t("status.actual", { value: pct(latest.progress.actual) })} value={latest.progress.actual} className="bg-primary" />
              <p className={cn("mt-auto text-body", latest.progress.pointsBehind > 0 ? "text-danger" : "text-success")}>
                {latest.progress.pointsBehind > 0 ? t("status.behind", { count: latest.progress.pointsBehind }) : t("status.onTrack")}
              </p>
            </Card>
            <Card title={t("status.costTitle")}>
              <dl className="grid grid-cols-[1fr_auto] gap-2 text-body">
                <dt className="text-ink-secondary">{t("status.actualToDate")}</dt>
                <dd className="text-right font-medium tabular-nums">{money(latest.cost.actual)}</dd>
                <dt className="text-ink-secondary">{t("status.eac")}</dt>
                <dd className="text-right font-medium tabular-nums">{money(latest.cost.estimateAtCompletion)}</dd>
              </dl>
              <p className={cn("mt-auto text-body", latest.cost.over > 0 ? "text-danger" : "text-ink-secondary")}>
                {latest.cost.over > 0
                  ? t("status.budgetOver", {
                      budget: money(latest.cost.approvedBudget),
                      over: money(latest.cost.over),
                      ratio: formatPercent(latest.cost.overRatio, "ratio", locale),
                    })
                  : t("status.budgetHeadroom", { budget: money(latest.cost.approvedBudget), headroom: money(-latest.cost.over) })}
              </p>
            </Card>
            <Card title={t("status.attentionTitle")}>
              {latest.attention.length === 0 ? (
                <p className="text-body text-ink-secondary">{t("status.attentionEmpty")}</p>
              ) : (
                <ul className="flex flex-col gap-2 text-body">
                  {latest.attention.map((a, i) => (
                    <li key={i} className="flex flex-col gap-0.5">
                      <span className="font-medium">{t(`overview.alert.${a.kind}`)}</span>
                      <span className="text-ink-secondary">{a.message}</span>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          </div>

          <Card>
            <div className="grid gap-5 @2xl:grid-cols-2">
              <Narrative title={t("status.summary")} text={latest.summary} />
              <Narrative title={t("status.achievements")} text={latest.achievements} />
              <Narrative title={t("status.nextPriorities")} text={latest.nextPriorities} />
              {latest.rationale && <Narrative title={t("status.rationale")} text={latest.rationale} />}
            </div>
          </Card>
        </>
      )}
    </div>
  );
}

function HistoryTab({ history }: { history: ReportHistoryRow[] }) {
  const t = useTranslations("projects");
  const locale = useLocale();
  const periodLabel = usePeriodLabel();
  const [page, setPage] = useState(1);
  const rows = [...history].sort((a, b) => b.reportedAt.localeCompare(a.reportedAt));
  // Heatmap: up to 12 published reports, oldest on the left.
  const trend = rows.filter((r) => !r.draft).slice(0, 12).reverse();
  const rag = (value: Rag | null) => (value ? <StatusBadge label={t(`rag.${value}`)} tone={ragTone[value]} /> : EMPTY_VALUE);

  const columns: DataTableColumn<ReportHistoryRow>[] = [
    { id: "period", header: t("status.colPeriod"), cell: (r) => (r.draft ? t("status.draftSuffix", { period: periodLabel(r.period) }) : periodLabel(r.period)) },
    { id: "date", header: t("status.colDate"), className: "whitespace-nowrap", cell: (r) => formatDate(r.reportedAt, locale) },
    ...ragDimensions.map(
      (d): DataTableColumn<ReportHistoryRow> => ({ id: d, header: t(`dimension.${d}`), align: "center", cell: (r) => rag(r.rag[d]) }),
    ),
    { id: "narrative", header: t("status.colNarrative"), className: "min-w-44", cell: (r) => r.narrative },
  ];

  return (
    <div className="flex flex-col gap-4">
      {trend.length > 0 && (
        <Card title={t("status.trendTitle", { count: trend.length })}>
          <div className="overflow-x-auto">
            <table className="w-full text-caption [&_th:first-child]:sticky [&_th:first-child]:left-0 [&_th:first-child]:bg-card">
              <caption className="sr-only">{t("status.trendTitle", { count: trend.length })}</caption>
              <thead>
                <tr>
                  <th className="w-32 pr-3 text-left font-medium text-ink-secondary" />
                  {trend.map((r) => (
                    <th key={r.id} className="px-2 pb-2 font-medium whitespace-nowrap text-ink-secondary">
                      {periodLabel(r.period)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {ragDimensions.map((d) => (
                  <tr key={d}>
                    <th scope="row" className="pr-3 text-left font-medium whitespace-nowrap">
                      {t(`dimension.${d}`)}
                    </th>
                    {trend.map((r) => {
                      const value = r.rag[d];
                      const Icon = RAG_ICON[value ?? "NONE"];
                      const label = value ? t(`rag.${value}`) : t("status.notAssessed");
                      return (
                        <td key={r.id} className="p-0.5">
                          <span
                            title={periodLabel(r.period) + " · " + label}
                            className={cn("flex h-7 min-w-10 items-center justify-center rounded-sm border", RAG_CELL[value ?? "NONE"])}
                          >
                            <Icon className="size-3.5" aria-hidden />
                            <span className="sr-only">{label}</span>
                          </span>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="text-caption text-ink-secondary">{t("status.trendLegend")}</p>
        </Card>
      )}

      <Card title={t("status.historyTitle")}>
        <p className="text-caption text-ink-secondary">{t("status.historyHint")}</p>
        <DataTable
          className={cn(reportTable, "[&_table]:min-w-[64rem] [&_tr>*:first-child]:w-32 [&_th]:whitespace-nowrap")}
          caption={t("status.historyTitle")}
          columns={columns}
          rows={rows.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)}
          getRowId={(r) => r.id}
          empty={<EmptyState description={t("status.historyEmpty")} />}
        />
        {rows.length > PAGE_SIZE && <Pagination page={page} pageSize={PAGE_SIZE} total={rows.length} onPageChange={setPage} />}
      </Card>
    </div>
  );
}

function InvestmentTab({ data, code }: { data: ProjectStatus; code: string }) {
  const t = useTranslations("projects");
  const locale = useLocale();
  const money = (v: number) => formatMoney(v, "EUR", locale);
  const signed = (v: number) => `${v > 0 ? "+" : ""}${money(v)}`;
  const { investment } = data;

  const projectColumns: DataTableColumn<InvestmentProjectRow>[] = [
    { id: "project", header: t("status.colProject"), cell: (r) => `${r.code} · ${r.name}` },
    { id: "budget", header: t("status.colBudget"), cell: (r) => money(r.budget), align: "right" },
    { id: "actual", header: t("status.colActual"), cell: (r) => money(r.actual), align: "right" },
    { id: "forecast", header: t("status.colForecast"), cell: (r) => money(r.forecast), align: "right" },
    {
      id: "variance",
      header: t("status.colVariance"),
      cell: (r) => <span className={r.variance < 0 ? "text-danger" : undefined}>{signed(r.variance)}</span>,
      align: "right",
    },
    {
      id: "health",
      header: t("status.colLatestStatus"),
      cell: (r) => (r.health ? <StatusBadge label={t(`rag.${r.health}`)} tone={ragTone[r.health]} /> : <StatusBadge label={t("rag.NONE")} />),
    },
  ];

  const itemColumns: DataTableColumn<InvestmentCostItem>[] = [
    { id: "name", header: t("status.colCostItem"), cell: (r) => r.name },
    { id: "allocated", header: t("status.colAllocated"), cell: (r) => money(r.allocated), align: "right" },
    { id: "actual", header: t("status.colActual"), cell: (r) => money(r.actual), align: "right" },
    {
      id: "spent",
      header: t("status.colSpent"),
      cell: (r) => <Bar label={formatPercent(r.spentRatio, "ratio", locale, 0)} value={r.spentRatio * 100} className="bg-primary" />,
    },
    { id: "forecast", header: t("status.colForecast"), cell: (r) => money(r.forecast), align: "right" },
    {
      id: "variance",
      header: t("status.colVariance"),
      cell: (r) => <span className={r.variance < 0 ? "text-danger" : undefined}>{signed(r.variance)}</span>,
      align: "right",
    },
  ];

  return (
    <div className="flex flex-col gap-4">
      <Card title={t("status.fundingTitle")}>
        <p className="text-body text-ink-secondary">
          {t("status.fundingLine", {
            plan: money(investment.costPlan),
            allocated: money(investment.allocated),
            notAllocated: money(investment.notAllocated),
          })}
        </p>
        <DataTable
          className={cn(reportTable, "[&_table]:min-w-[52rem]")}
          caption={t("status.fundingTitle")}
          columns={projectColumns}
          rows={investment.projects}
          getRowId={(r) => r.code}
          empty={<EmptyState />}
        />
      </Card>
      <Card title={t("status.costItemsTitle", { code })}>
        <p className="text-caption text-ink-secondary">{t("status.costItemsHint")}</p>
        <DataTable
          className={cn(reportTable, "[&_table]:min-w-[52rem]")}
          caption={t("status.costItemsTitle", { code })}
          columns={itemColumns}
          rows={[...investment.costItems].sort((a, b) => b.allocated - a.allocated)}
          getRowId={(r) => r.id}
          empty={<EmptyState description={t("status.costItemsEmpty")} />}
        />
        {investment.costItems.length > 0 && (
          <p className="rounded-lg bg-accent px-4 py-3 text-right text-body font-semibold tabular-nums">
            {t("status.total")}: {money(investment.costItemsTotal.allocated)} · {t("status.colActual")} {money(investment.costItemsTotal.actual)} ·{" "}
            {t("status.colForecast")} {money(investment.costItemsTotal.forecast)} · {t("status.colVariance")} {signed(investment.costItemsTotal.variance)}
          </p>
        )}
        <p className="text-caption text-ink-secondary">{t("status.investmentFooter")}</p>
      </Card>
    </div>
  );
}

function BenefitsTab({ benefits, onSave, closed }: { benefits: BenefitKpi[]; onSave?: StatusReportWrites["saveBenefit"]; closed: boolean }) {
  const t = useTranslations("projects.status");
  const locale = useLocale();
  // Values are edited in place, like the Canvas app; save is disabled for closed projects or without changes.
  const editable = !!onSave && !closed;
  const [drafts, setDrafts] = useState<Record<string, { actual: string; note: string }>>({});
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const draftOf = (r: BenefitKpi) => drafts[r.id] ?? { actual: r.actual === null ? "" : String(r.actual), note: r.note };
  const changed = (r: BenefitKpi) => {
    const d = draftOf(r);
    return d.actual !== (r.actual === null ? "" : String(r.actual)) || d.note !== r.note;
  };
  const edit = (r: BenefitKpi, patch: Partial<{ actual: string; note: string }>) => setDrafts((all) => ({ ...all, [r.id]: { ...draftOf(r), ...patch } }));

  function save(r: BenefitKpi) {
    const d = draftOf(r);
    const actual = parseActual(d.actual);
    if (actual === null) return setMessage({ ok: false, text: t("report.benefitNumber") });
    if (!onSave?.(r, actual, d.note.trim())) return setMessage({ ok: false, text: t("report.benefitFailed") });
    setDrafts((all) => Object.fromEntries(Object.entries(all).filter(([id]) => id !== r.id)));
    setMessage({ ok: true, text: t("report.benefitSaved", { name: r.name }) });
  }
  const value = (v: number | null, unit: string) => (v === null ? EMPTY_VALUE : `${formatNumber(v, locale, Number.isInteger(v) ? 0 : 1)} ${unit}`);

  const columns: DataTableColumn<BenefitKpi>[] = [
    {
      id: "name",
      header: t("colBenefit"),
      cell: (r) => (
        <div className="flex flex-col">
          <span className="font-medium">{r.name}</span>
          <span className="text-caption text-ink-secondary">
            {r.measuredAt ? t("measured", { date: formatDate(r.measuredAt, locale) }) : t("notMeasured")}
          </span>
        </div>
      ),
    },
    { id: "target", header: t("colTarget"), cell: (r) => value(r.target, r.unit), align: "right" },
    {
      id: "actual",
      header: t("colActual"),
      cell: (r) =>
        editable ? (
          <Input
            value={draftOf(r).actual}
            onChange={(e) => edit(r, { actual: e.target.value })}
            inputMode="decimal"
            aria-label={t("report.benefitActualLabel", { name: r.name })}
            className="h-control w-28 text-right tabular-nums"
          />
        ) : (
          value(r.actual, r.unit)
        ),
      align: "right",
    },
    {
      id: "achieved",
      header: t("colAchieved"),
      cell: (r) => (r.achievedRatio === null ? EMPTY_VALUE : formatPercent(r.achievedRatio, "ratio", locale, 0)),
      align: "right",
    },
    {
      id: "note",
      header: t("colNote"),
      cell: (r) =>
        editable ? (
          <Input
            value={draftOf(r).note}
            onChange={(e) => edit(r, { note: e.target.value })}
            aria-label={t("report.benefitNoteLabel", { name: r.name })}
            className="h-control min-w-40"
          />
        ) : (
          r.note || EMPTY_VALUE
        ),
    },
    ...(editable
      ? [
          {
            id: "save",
            header: "",
            align: "right" as const,
            cell: (r: BenefitKpi) => (
              <Button className="h-control" variant="outline" disabled={!changed(r)} onClick={() => save(r)}>
                {t("report.benefitSave")}
              </Button>
            ),
          },
        ]
      : []),
  ];

  return (
    <Card title={t("benefitsTitle")}>
      <p className="text-caption text-ink-secondary">{t("benefitsHint")}</p>
      {message && (
        <p role="status" className={message.ok ? "text-body text-success" : "text-body text-danger"}>
          {message.text}
        </p>
      )}
      <DataTable
        className={cn(reportTable, "[&_table]:min-w-[48rem]")}
        caption={t("benefitsTitle")}
        columns={columns}
        rows={[...benefits].sort((a, b) => a.name.localeCompare(b.name))}
        getRowId={(r) => r.id}
        empty={<EmptyState description={t("benefitsEmpty")} />}
      />
    </Card>
  );
}

function ChangeLine({ change, label, compact = false }: { change: RagChange; label: string; compact?: boolean }) {
  const Icon = CHANGE_ICON[change];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1",
        compact ? "text-caption" : "text-body",
        change === "BETTER" && "text-success",
        change === "WORSE" && "text-danger",
        (change === "SAME" || change === "FIRST") && "text-ink-secondary",
      )}
    >
      {Icon && <Icon className="size-3.5 shrink-0" aria-hidden />}
      {label}
    </span>
  );
}

function Bar({ label, value, className }: { label: string; value: number; className: string }) {
  return (
    <div className="flex flex-col gap-1">
      <span className="text-caption text-ink-secondary">{label}</span>
      <div className="h-2 w-full overflow-hidden rounded-full bg-muted" aria-hidden>
        <div className={cn("h-full", className)} style={{ width: `${Math.max(0, Math.min(100, value))}%` }} />
      </div>
    </div>
  );
}

function Narrative({ title, text }: { title: string; text: string }) {
  return (
    <div className="flex flex-col gap-1">
      <h3 className="text-body font-semibold">{title}</h3>
      <p className="text-body whitespace-pre-line text-ink-secondary">{text}</p>
    </div>
  );
}

function Card({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <section className="flex min-w-0 flex-col gap-4 rounded-lg border bg-card p-4 wrap-anywhere xl:p-5">
      {title && <h3 className="text-card-title font-semibold">{title}</h3>}
      {children}
    </section>
  );
}
