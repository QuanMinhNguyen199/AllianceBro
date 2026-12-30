"use client";

import { useState } from "react";
import { Button, Table, TextInput } from "@mantine/core";
import { ArrowDown, ArrowUp, Check, FilePenLine, Minus, Plus, TriangleAlert, X } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { DataTable, type DataTableColumn } from "@/components/shared/data-table/data-table";
import { Pagination } from "@/components/shared/data-table/pagination";
import { HealthBadge } from "@/components/shared/display/health-badge";
import { EmptyState } from "@/components/shared/feedback/empty-state";
import { PageTabs } from "@/components/page-tabs";
import { EMPTY_VALUE, formatDate, formatMoney, formatNumber, formatPercent } from "@/lib/formatters";
import { healthLevels } from "@/lib/health";
import { cn } from "@/lib/utils";
import type { ProjectSummary, Rag } from "./model";
import {
  ragDimensions,
  type BenefitKpi,
  type InvestmentCostItem,
  type InvestmentProjectRow,
  type ProjectStatus,
  type RagChange,
  type ReportHistoryRow,
} from "./status-model";
import { ProjectName } from "./components/project-name";
import { ProjectHeader } from "./components/project-header";
import { BudgetChangeButton, type BudgetChangeAccess } from "./components/budget-change-button";
import { StatusReportFormCard } from "./components/status-report-form-card";
import { parseActual, type OpenBlock, type ReportForm, type ReportSuggestion } from "./status-report-form";
import { Section } from "@/components/shared/display/section";
import { StatCard, StatStrip } from "@/components/shared/display/stat-card";

const PAGE_SIZE = 10;

const reportTable = cn(
  "tabular-nums [&_tr>*]:px-3 [&_th]:whitespace-normal [&_td]:wrap-break-word",
  "[&_tr>*:first-child]:sticky [&_tr>*:first-child]:left-0 [&_tr>*:first-child]:z-10",
  "[&_tr>*:first-child]:w-44 [&_tr>*:first-child]:min-w-32 @max-lg:[&_tr>*:first-child]:w-28 @max-lg:[&_tr>*:first-child]:min-w-28",
  "[&_th:first-child]:bg-card [&_td:first-child]:bg-card [&_tr:hover>td:first-child]:bg-row-hover",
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
  const locale = useLocale();
  const periodLabel = usePeriodLabel();
  const [tab, setTab] = useState("overview");
  const [formOpen, setFormOpen] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  const facts = data.latest
    ? [
        { label: t("factLatest"), value: periodLabel(data.latest.period) },
        { label: t("factPublished"), value: formatDate(data.latest.publishedAt, locale) },
      ]
    : [];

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
    <PageTabs
      scope={selected.code}
      header={
        <ProjectHeader
          title={t("title")}
          projects={projects}
          selected={selected}
          onSelect={onSelect}
          facts={facts}
          actions={
            <>
              {budgetChange && (
                <div className="[&_button]:h-control [&_button]:bg-card [&>div>span]:rounded-lg [&>div>span]:border [&>div>span]:bg-card [&>div>span]:px-3 [&>div>span]:py-2">
                  <BudgetChangeButton access={budgetChange} />
                </div>
              )}
              {writes && (
                <Button
                  variant={formOpen ? "default" : "filled"}
                  onClick={toggleForm}
                  size="md"
                  leftSection={formOpen ? <X aria-hidden /> : writes.draft ? <FilePenLine aria-hidden /> : <Plus aria-hidden />}
                >
                  {formOpen ? t("report.closeForm") : writes.draft ? t("report.continueDraft") : t("report.newReport")}
                </Button>
              )}
            </>
          }
        />
      }
      label={t("title")}
      tabs={[
        { value: "overview", label: t("tabOverview") },
        { value: "history", label: t("tabHistory") },
        { value: "investment", label: t("tabInvestment") },
        { value: "benefits", label: t("tabBenefits") },
      ]}
      value={tab}
      onChange={(next) => {
        setTab(next);
        document.getElementById("main-content")?.scrollTo({ top: 0 });
      }}
    >
      <div className="@container flex min-w-0 flex-col gap-4 lg:gap-5">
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
    </PageTabs>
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
        <Section>
          <EmptyState title={t("status.emptyOverview")} />
        </Section>
      ) : (
        <>
          <dl className="flex flex-wrap gap-px overflow-hidden rounded-lg border bg-border">
            {ragDimensions.map((d) => {
              const rag = latest.rag[d];
              return (
                <div key={d} className="flex min-w-fit flex-[1_1_10rem] flex-col gap-1.5 bg-card px-4 py-3">
                  <dt className="text-sm whitespace-nowrap text-muted-foreground">{t(`dimension.${d}`)}</dt>
                  <dd className="flex items-center gap-2 whitespace-nowrap">
                    {rag ? <HealthBadge health={rag} /> : t("status.notAssessed")}
                    <ChangeMark change={latest.change[d]} label={t(`status.change.${latest.change[d]}`)} />
                  </dd>
                </div>
              );
            })}
          </dl>

          <div className="grid gap-4 @min-[58rem]:grid-cols-3">
            <Section title={t("status.attentionTitle")}>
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
            </Section>
            <Section title={t("status.progressTitle")}>
              <Bar label={t("status.planned", { value: pct(latest.progress.planned) })} value={latest.progress.planned} className="bg-muted-foreground" />
              <Bar label={t("status.actual", { value: pct(latest.progress.actual) })} value={latest.progress.actual} className="bg-primary" />
              <p className={cn("mt-auto text-body", latest.progress.pointsBehind > 0 ? "text-danger" : "text-success")}>
                {latest.progress.pointsBehind > 0 ? t("status.behind", { count: latest.progress.pointsBehind }) : t("status.onTrack")}
              </p>
            </Section>
            <Section title={t("status.costTitle")}>
              <dl className="grid grid-cols-[1fr_auto] gap-2 text-body">
                <dt className="text-ink-secondary">{t("status.actualToDate")}</dt>
                <dd className="text-right font-medium tabular-nums">{money(latest.cost.actual)}</dd>
                <dt className="text-ink-secondary">{t("status.eac")}</dt>
                <dd className="text-right font-medium tabular-nums">{money(latest.cost.estimateAtCompletion)}</dd>
                <dt className="text-ink-secondary">{t("status.approvedBudget")}</dt>
                <dd className="text-right font-medium tabular-nums">{money(latest.cost.approvedBudget)}</dd>
                <dt className={cn("border-t pt-2 font-semibold", latest.cost.over > 0 && "text-danger")}>{t(latest.cost.over > 0 ? "plan.outlookOver" : "plan.outlookHeadroom")}</dt>
                <dd className={cn("border-t pt-2 text-right font-semibold tabular-nums", latest.cost.over > 0 && "text-danger")}>
                  {money(Math.abs(latest.cost.over))}
                  {latest.cost.over > 0 && ` (${formatPercent(latest.cost.overRatio, "ratio", locale)})`}
                </dd>
              </dl>
            </Section>
          </div>

          <Section>
            <div className="grid gap-5 @2xl:grid-cols-2">
              <Narrative title={t("status.summary")} text={latest.summary} />
              <Narrative title={t("status.achievements")} text={latest.achievements} />
              <Narrative title={t("status.nextPriorities")} text={latest.nextPriorities} />
              {latest.rationale && <Narrative title={t("status.rationale")} text={latest.rationale} />}
            </div>
          </Section>
        </>
      )}
    </div>
  );
}

// A long history scrolls sideways; start at the newest report.
const showLatest = (frame: HTMLElement | null) => { if (frame) frame.scrollLeft = frame.scrollWidth; };

function HistoryTab({ history }: { history: ReportHistoryRow[] }) {
  const t = useTranslations("projects");
  const locale = useLocale();
  const health = useTranslations("shared.health");
  const periodLabel = usePeriodLabel();
  const [page, setPage] = useState(1);
  const rows = [...history].sort((a, b) => b.reportedAt.localeCompare(a.reportedAt));
  // Every published report, oldest on the left; the table below then only needs the overall status.
  const trend = rows.filter((r) => !r.draft).reverse();
  const rag = (value: Rag | null) => (value ? <HealthBadge health={value} /> : EMPTY_VALUE);

  const columns: DataTableColumn<ReportHistoryRow>[] = [
    { id: "period", header: t("status.colPeriod"), cell: (r) => (r.draft ? t("status.draftSuffix", { period: periodLabel(r.period) }) : periodLabel(r.period)) },
    { id: "overall", header: t("dimension.overall"), className: "whitespace-nowrap", cell: (r) => rag(r.rag.overall) },
    { id: "date", header: t("status.colDate"), className: "whitespace-nowrap", cell: (r) => formatDate(r.reportedAt, locale) },
    { id: "narrative", header: t("status.colNarrative"), className: "w-full min-w-44", cell: (r) => r.narrative },
  ];

  return (
    <div className="flex flex-col gap-4">
      {trend.length > 0 && (
        <Section title={t("status.trendTitle")}>
          <div ref={showLatest} className="relative overflow-x-auto">
            <Table withRowBorders={false} highlightOnHover={false} className="w-full text-caption [&_tr]:border-0 [&_th:first-child]:sticky [&_th:first-child]:left-0 [&_th:first-child]:bg-card">
              <caption className="sr-only">{t("status.trendTitle")}</caption>
              <Table.Thead>
                <Table.Tr>
                  <Table.Th className="w-32 pr-3 text-left font-medium text-ink-secondary" />
                  {trend.map((r) => (
                    <Table.Th key={r.id} className="h-auto px-2 pb-2 text-center text-ink-secondary">
                      {periodLabel(r.period)}
                    </Table.Th>
                  ))}
                </Table.Tr>
              </Table.Thead>
              <Table.Tbody>
                {ragDimensions.map((d) => (
                  <Table.Tr key={d}>
                    <Table.Th scope="row" className="h-auto py-0 pr-3 pl-0">
                      {t(`dimension.${d}`)}
                    </Table.Th>
                    {trend.map((r) => {
                      const value = r.rag[d];
                      const Icon = RAG_ICON[value ?? "NONE"];
                      const label = value ? health(value) : t("status.notAssessed");
                      return (
                        <Table.Td key={r.id} className="p-0.5">
                          <span
                            title={periodLabel(r.period) + " · " + label}
                            className={cn("flex h-7 min-w-10 items-center justify-center rounded-sm border", RAG_CELL[value ?? "NONE"])}
                          >
                            <Icon className="size-3.5" aria-hidden />
                            <span className="sr-only">{label}</span>
                          </span>
                        </Table.Td>
                      );
                    })}
                  </Table.Tr>
                ))}
              </Table.Tbody>
            </Table>
          </div>
          <ul className="flex flex-wrap gap-x-4 gap-y-1 text-caption text-ink-secondary">
            {healthLevels.map((level) => {
              const Icon = RAG_ICON[level];
              return (
                <li key={level} className="inline-flex items-center gap-1.5 whitespace-nowrap">
                  <span className={cn("flex size-4 items-center justify-center rounded-sm border", RAG_CELL[level])}><Icon className="size-3" aria-hidden /></span>
                  {level === "NONE" ? t("status.notAssessed") : health(level)}
                </li>
              );
            })}
          </ul>
        </Section>
      )}

      <div className="@container min-w-0">
        <DataTable
          className={cn(reportTable, "[&_table]:min-w-[40rem] [&_tr>*:first-child]:w-32 [&_th]:whitespace-nowrap")}
          caption={t("status.historyTitle")}
          columns={columns}
          rows={rows.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)}
          getRowId={(r) => r.id}
          empty={<EmptyState title={t("status.historyEmpty")} />}
        />
        {rows.length > PAGE_SIZE && <Pagination page={page} pageSize={PAGE_SIZE} total={rows.length} onPageChange={setPage} />}
      </div>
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
    { id: "project", header: t("status.colProject"), cell: (r) => <ProjectName code={r.code} name={r.name} /> },
    { id: "health", header: t("overview.colHealth"), cell: (r) => <HealthBadge health={r.health} /> },
    { id: "budget", header: t("status.colBudget"), cell: (r) => money(r.budget), align: "right" },
    { id: "actual", header: t("status.colActual"), cell: (r) => money(r.actual), align: "right" },
    { id: "forecast", header: t("status.colForecast"), cell: (r) => money(r.forecast), align: "right" },
    {
      id: "variance",
      header: t("status.colVariance"),
      cell: (r) => <span className={cn("whitespace-nowrap!", r.variance < 0 && "text-danger")}>{signed(r.variance)}</span>,
      align: "right",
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
      cell: (r) => <span className={cn("whitespace-nowrap!", r.variance < 0 && "text-danger")}>{signed(r.variance)}</span>,
      align: "right",
    },
  ];

  return (
    <div className="flex flex-col gap-4">
      <Section title={t("status.fundingTitle")}>
        <StatStrip>
          <StatCard label={t("status.fundingPlan")} value={money(investment.costPlan)} />
          <StatCard label={t("status.fundingAllocated")} value={money(investment.allocated)} />
          <StatCard label={t("status.fundingOpen")} value={money(investment.notAllocated)} />
        </StatStrip>
        <DataTable
          className={cn(reportTable, "[&_table]:min-w-[52rem] [&_tr>*:first-child]:min-w-44 @max-lg:[&_tr>*:first-child]:w-44 @max-lg:[&_tr>*:first-child]:min-w-44")}
          caption={t("status.fundingTitle")}
          columns={projectColumns}
          rows={investment.projects}
          getRowId={(r) => r.code}
          empty={<EmptyState />}
        />
      </Section>
      <Section title={t("status.costItemsTitle", { code })}>
        <DataTable
          className={cn(reportTable, "[&_table]:min-w-[52rem]")}
          caption={t("status.costItemsTitle", { code })}
          columns={itemColumns}
          rows={[...investment.costItems].sort((a, b) => b.allocated - a.allocated)}
          getRowId={(r) => r.id}
          empty={<EmptyState title={t("status.costItemsEmpty")} />}
          footer={{
            name: t("status.total"),
            allocated: money(investment.costItemsTotal.allocated),
            actual: money(investment.costItemsTotal.actual),
            forecast: money(investment.costItemsTotal.forecast),
            variance: signed(investment.costItemsTotal.variance),
          }}
        />
      </Section>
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
        <span className="font-medium">{r.name}</span>
      ),
    },
    {
      id: "achieved",
      header: t("colAchieved"),
      cell: (r) => (r.achievedRatio === null ? EMPTY_VALUE : formatPercent(r.achievedRatio, "ratio", locale, 0)),
      align: "right",
    },
    { id: "target", header: t("colTarget"), cell: (r) => value(r.target, r.unit), align: "right" },
    {
      id: "actual",
      header: t("colActual"),
      cell: (r) =>
        editable ? (
          <TextInput
            value={draftOf(r).actual}
            onChange={(e) => edit(r, { actual: e.target.value })}
            inputMode="decimal"
            aria-label={t("report.benefitActualLabel", { name: r.name })}
            className="w-28"
            classNames={{ input: "text-right tabular-nums" }}
          />
        ) : (
          value(r.actual, r.unit)
        ),
      align: "right",
    },
    { id: "measured", header: t("colMeasured"), cell: (r) => (r.measuredAt ? formatDate(r.measuredAt, locale) : t("notMeasured")) },
    {
      id: "note",
      header: t("colNote"),
      cell: (r) =>
        editable ? (
          <TextInput
            value={draftOf(r).note}
            onChange={(e) => edit(r, { note: e.target.value })}
            aria-label={t("report.benefitNoteLabel", { name: r.name })}
            className="min-w-40"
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
              <Button variant="default" disabled={!changed(r)} onClick={() => save(r)} size="md">
                {t("report.benefitSave")}
              </Button>
            ),
          },
        ]
      : []),
  ];

  return (
    <div className="@container flex min-w-0 flex-col gap-4">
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
        empty={<EmptyState title={t("benefitsEmpty")} />}
      />
    </div>
  );
}

// Movement since the previous report; no mark when nothing moved.
function ChangeMark({ change, label }: { change: RagChange; label: string }) {
  if (change !== "BETTER" && change !== "WORSE") return null;
  const Icon = change === "BETTER" ? ArrowUp : ArrowDown;
  return (
    <span title={label} className={change === "BETTER" ? "text-success" : "text-danger"}>
      <Icon className="size-4" aria-hidden />
      <span className="sr-only">{label}</span>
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
