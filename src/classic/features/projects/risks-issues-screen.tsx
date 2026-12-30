"use client";

import { ArrowUpRight, ChevronRight, CircleAlert, ClockAlert, Eye, ListChecks, Plus, ShieldAlert, X } from "lucide-react";
import { useState, type ReactNode } from "react";
import { useLocale, useTranslations } from "@/classic/i18n";
import { Button } from "@/classic/components/ui/button";
import type { DataTableColumn } from "@/classic/components/shared/data-table/data-table";
import { InboxTable, TableAction } from "@/classic/components/shared/data-table/inbox-table";
import { StatusBadge, type StatusTone } from "@/classic/components/shared/display/status-badge";
import { EmptyState } from "@/classic/components/shared/feedback/empty-state";
import { InboxFilters } from "@/classic/components/shared/filters/filter-bar";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/classic/components/ui/select";
import { HeaderTabs } from "@/classic/components/header-tabs";
import { EMPTY_VALUE, formatDate, formatPercent } from "@/lib/formatters";
import { cn } from "@/lib/utils";
import type { ProjectSummary } from "@/features/projects/model";
import {
  filterImpacts,
  filterRaid,
  impactAreas,
  levels,
  riskMatrix,
  sortRaid,
  type DeliveryHealth,
  type LevelFilter,
  type ProjectRisks,
  type RaidInput,
  type RaidItem,
  type RaidStatus,
  type RaidTab,
  type RaidType,
  type StatusFilter,
  type TaskImpact,
} from "@/features/projects/risk-model";
import { ProjectHeader } from "./components/project-header";
import type { BudgetChangeAccess } from "./components/budget-change-button";
import { RaidDetailDialog, type RaidDetailWrites } from "./components/raid-detail-dialog";
import { RaidForm } from "./components/raid-form";

const PAGE_SIZE = 10;
const STATUS_TONE: Record<RaidStatus, StatusTone> = { OPEN: "danger", MITIGATING: "warning", CLOSED: "success" };
const HEALTH_TONE: Record<DeliveryHealth, StatusTone> = { ON_TRACK: "success", AT_RISK: "warning", DELAYED: "warning", BLOCKED: "danger" };
const HEALTH_BAR: Record<DeliveryHealth, string> = { ON_TRACK: "bg-success", AT_RISK: "bg-warning/50", DELAYED: "bg-warning", BLOCKED: "bg-danger" };
// Score bands: 9+ red, 4-8 amber, 3 or less green.
const scoreCell = (score: number) =>
  score >= 9
    ? "border-danger-border bg-danger-subtle text-danger"
    : score >= 4
      ? "border-warning-border bg-warning-subtle text-warning"
      : "border-success-border bg-success-subtle text-success";
const LEVEL_VALUE = { CRITICAL: 4, HIGH: 3, MEDIUM: 2, LOW: 1 } as const;

interface RisksIssuesProps {
  projects: ProjectSummary[];
  selected: ProjectSummary;
  onSelect: (code: string) => void;
  data: ProjectRisks;
  // shown only with projects.raid
  writes?: RisksWrites;
  budgetChange?: BudgetChangeAccess;
}

export interface RisksWrites extends RaidDetailWrites {
  // returns false when nothing was saved
  add: (input: RaidInput) => boolean;
}

export function RisksIssues({ projects, selected, onSelect, data, writes, budgetChange }: RisksIssuesProps) {
  const t = useTranslations("projects.risks");
  const [tab, setTab] = useState<RaidTab>("risk");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<StatusFilter>("ALL");
  const [level, setLevel] = useState<LevelFilter>("ALL");
  const [page, setPage] = useState(1);
  const [form, setForm] = useState<RaidType | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const open = data.items.find((i) => i.id === openId) ?? null;
  const resetPage = <T,>(set: (v: T) => void) => (v: T) => {
    set(v);
    setPage(1);
  };

  const counts = {
    risk: data.items.filter((i) => i.type === "RISK" && i.status !== "CLOSED").length,
    issue: data.items.filter((i) => i.type === "ISSUE" && i.status !== "CLOSED").length,
    impact: data.impacts.length,
    escalation: data.items.filter((i) => i.escalated).length,
  };
  const rows = tab === "impact" ? [] : sortRaid(filterRaid(data.items, tab, search, status, level));
  const impacts = tab === "impact" ? filterImpacts(data.impacts, search) : [];
  const pagination = { page, pageSize: PAGE_SIZE, total: tab === "impact" ? impacts.length : rows.length, onPageChange: setPage };
  const slice = <T,>(list: T[]) => list.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const formType: RaidType = tab === "issue" ? "ISSUE" : "RISK";

  function add(input: RaidInput) {
    if (!writes?.add(input)) return false;
    setForm(null);
    setMessage(t(input.type === "RISK" ? "edit.riskAdded" : "edit.issueAdded"));
    return true;
  }

  const { reviewsOverdue, resolutionOverdue } = data.summary;
  const onOpen = (item: RaidItem) => setOpenId(item.id);

  return (
    <HeaderTabs
      label={t("title")}
      tabs={[
        { value: "risk", label: t("tabRisk"), count: counts.risk, icon: ShieldAlert },
        { value: "issue", label: t("tabIssue"), count: counts.issue, icon: CircleAlert },
        { value: "impact", label: t("tabImpact"), count: counts.impact, icon: ListChecks },
        { value: "escalation", label: t("tabEscalation"), count: counts.escalation, icon: ArrowUpRight },
      ]}
      value={tab}
      onChange={(next) => {
        resetPage(setTab)(next as RaidTab);
        document.getElementById("main-content")?.scrollTo({ top: 0 });
      }}
    >
      <div className="@container flex min-w-0 flex-col gap-4 lg:gap-5">
        <ProjectHeader
          title={t("title")}
          projects={projects}
          selected={selected}
          onSelect={onSelect}
          details={
            reviewsOverdue || resolutionOverdue ? (
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-danger">
                {reviewsOverdue > 0 && (
                  <span className="inline-flex items-center gap-1.5">
                    <ClockAlert className="size-4 shrink-0" aria-hidden />
                    {t("reviewsOverdue", { count: reviewsOverdue })}
                  </span>
                )}
                {resolutionOverdue > 0 && (
                  <span className="inline-flex items-center gap-1.5">
                    <ClockAlert className="size-4 shrink-0" aria-hidden />
                    {t("resolutionOverdue", { count: resolutionOverdue })}
                  </span>
                )}
              </div>
            ) : t("noOverdue")
          }
          actions={
            writes && (
              <Button
                className="h-control px-4"
                variant={form ? "outline" : "default"}
                onClick={() => {
                  setMessage(null);
                  setForm(form ? null : formType);
                }}
              >
                {form ? <X aria-hidden /> : <Plus aria-hidden />}
                {form ? t("edit.closeForm") : t(formType === "RISK" ? "edit.addRisk" : "edit.addIssue")}
              </Button>
            )
          }
        />
        {message && (
          <p role="status" className="rounded-lg border border-success-border bg-success-subtle px-4 py-3 text-body text-success">
            {message}
          </p>
        )}
        {writes && form && <RaidForm key={form} code={selected.code} type={form} people={data.people} tasks={data.openTasks} onSave={add} onCancel={() => setForm(null)} />}

        {tab === "risk" && <RiskCharts data={data} onOpen={onOpen} />}
        {tab === "issue" && <IssueCharts data={data} />}
        {tab === "impact" && <ImpactCharts data={data} />}

        <InboxFilters
          search={search}
          onSearchChange={resetPage(setSearch)}
          searchPlaceholder={t(tab === "impact" ? "searchImpact" : "search")}
        >
          {tab !== "impact" && (
            <>
              <Select value={status} onValueChange={(v) => resetPage(setStatus)(v as StatusFilter)}>
                <SelectTrigger className="w-44 bg-card data-[size=default]:h-control max-sm:w-full" aria-label={t("statusLabel")}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {(["ALL", "ACTIVE", "CLOSED"] as const).map((s) => (
                    <SelectItem key={s} value={s}>
                      {t(`statusFilter.${s}`)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select value={level} onValueChange={(v) => resetPage(setLevel)(v as LevelFilter)}>
                <SelectTrigger className="w-44 bg-card data-[size=default]:h-control max-sm:w-full" aria-label={t("levelLabel")}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">{t("levelAll")}</SelectItem>
                  {levels.map((l) => (
                    <SelectItem key={l} value={l}>
                      {t(`level.${l}`)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </>
          )}
        </InboxFilters>

        {tab === "impact" ? (
          <InboxTable
            {...pagination}
            title={t("impactTableTitle")}
            columns={impactColumns(t)}
            rows={slice(impacts)}
            getRowId={i => i.id}
            empty={<EmptyState variant={search ? "no-results" : "no-data"} description={search ? undefined : t("impactEmpty")} />}
          />
        ) : (
          <RaidTable
            {...pagination}
            tab={tab}
            rows={slice(rows)}
            onOpen={onOpen}
            filtered={search !== "" || status !== "ALL" || level !== "ALL"}
          />
        )}
        {open && <RaidDetailDialog key={open.id} item={open} writes={writes} budgetChange={budgetChange} onClose={() => setOpenId(null)} />}
      </div>
    </HeaderTabs>
  );
}

interface RaidTableProps {
  rows: RaidItem[];
  tab: Exclude<RaidTab, "impact">;
  onOpen: (item: RaidItem) => void;
  filtered: boolean;
  page: number;
  pageSize: number;
  total: number;
  onPageChange: (page: number) => void;
}

// InboxTable stacks cells on narrow screens, where column headings are hidden.
function labeled<T>(columns: DataTableColumn<T>[]) {
  return columns.map((col): DataTableColumn<T> => {
    const showLabel = col.id !== "title" && col.id !== "actions";
    return {
      ...col,
      className: cn(
        "max-w-full wrap-anywhere @3xl:whitespace-normal",
        showLabel && "w-full @3xl:w-auto",
        col.className,
      ),
      cell: showLabel ? row => (
        <div className="@max-3xl:grid @max-3xl:grid-cols-[40%_1fr] @max-3xl:items-start @max-3xl:gap-2">
          <span className="text-caption text-ink-secondary @3xl:hidden">{col.header}</span>
          <div className="min-w-0">{col.cell(row)}</div>
        </div>
      ) : col.cell,
    };
  });
}

function RaidTable({ rows, tab, onOpen, filtered, ...pagination }: RaidTableProps) {
  const t = useTranslations("projects.risks");
  const locale = useLocale();
  const issue = tab === "issue";
  const escalations = tab === "escalation";
  const columns: DataTableColumn<RaidItem>[] = [
    {
      id: "title",
      header: t(issue ? "colIssue" : escalations ? "colRecord" : "colRisk"),
      className: "flex-1 @max-3xl:order-first @3xl:w-[22%]",
      cell: i => (
        <>
          <span className="block font-semibold">{i.title}</span>
          <span className="text-caption text-ink-secondary">{i.key}</span>
        </>
      ),
    },
    {
      id: "affected",
      header: t("colAffected"),
      cell: i => i.affected.length
        ? i.affected.map(a => a.task + " · " + t(`health.${a.kind}`)).join(", ")
        : EMPTY_VALUE,
    },
    issue
      ? { id: "plan", header: t("colPlan"), cell: i => i.resolutionPlan ?? EMPTY_VALUE }
      : {
          id: "response",
          header: t("colResponse"),
          cell: i => i.type === "ISSUE" ? t("issueType") : i.response ? t(`response.${i.response}`) : EMPTY_VALUE,
        },
    { id: "owner", header: t("colOwner"), cell: i => i.owner ?? EMPTY_VALUE },
    {
      id: "status",
      header: t("colStatus"),
      className: "@min-[60rem]:whitespace-nowrap",
      cell: i => <StatusBadge label={t(`raidStatus.${i.status}`)} tone={STATUS_TONE[i.status]} />,
    },
    {
      id: "score",
      header: t(issue ? "colSeverity" : "colScore"),
      className: "@min-[60rem]:whitespace-nowrap",
      cell: i => i.type === "RISK" ? (
        <span className={cn("inline-flex rounded-full border px-2 text-caption font-medium whitespace-nowrap", scoreCell(i.score))}>
          {t("scoreValue", { score: i.score, level: t(`level.${i.scoreLevel}`) })}
        </span>
      ) : t(`level.${i.severity}`),
    },
    {
      id: "due",
      header: t(issue ? "colDue" : "colReview"),
      cell: i => i.dueDate ? (
        <span className={cn("inline-block tabular-nums whitespace-nowrap", i.overdue && "text-danger")}>
          {formatDate(i.dueDate, locale)}
          {i.overdue && <span className="block text-caption">{t("overdueTag")}</span>}
        </span>
      ) : t("noDueDate"),
    },
    {
      id: "actions",
      header: t("colActions"),
      align: "center",
      className: "ml-auto @max-3xl:order-first @3xl:w-20 @3xl:whitespace-nowrap",
      cell: i => (
        <TableAction label={t("viewDetails")} context={i.key} onClick={() => onOpen(i)}>
          <Eye aria-hidden />
        </TableAction>
      ),
    },
  ];
  return (
    <InboxTable
      {...pagination}
      title={t(issue ? "issueTableTitle" : escalations ? "escalationTableTitle" : "riskTableTitle")}
      columns={labeled(columns)}
      rows={rows}
      getRowId={i => i.id}
      onRowClick={onOpen}
      empty={
        <EmptyState
          variant={filtered ? "no-results" : "no-data"}
          description={filtered ? undefined : t(issue ? "issuesEmpty" : escalations ? "escalationsEmpty" : "risksEmpty")}
        />
      }
    />
  );
}

function impactColumns(t: ReturnType<typeof useTranslations<"projects.risks">>) {
  return labeled<TaskImpact>([
    {
      id: "title",
      header: t("colTask"),
      className: "w-full @3xl:w-1/4",
      cell: i => <span className="font-semibold"><span className="mr-2 text-ink-secondary">{i.wbs}</span>{i.task}</span>,
    },
    { id: "health", header: t("colHealth"), cell: i => <StatusBadge label={t(`health.${i.health}`)} tone={HEALTH_TONE[i.health]} /> },
    { id: "origin", header: t("colOrigin"), cell: i => t(`origin.${i.origin}`) },
    { id: "sources", header: t("colSources"), cell: i => i.sources.join(", ") },
    { id: "impact", header: t("colImpact"), cell: i => i.impact },
  ]);
}

function RiskCharts({ data, onOpen }: { data: ProjectRisks; onOpen: (item: RaidItem) => void }) {
  const t = useTranslations("projects.risks");
  const locale = useLocale();
  const matrix = riskMatrix(data.items);
  const impactLevels = [...levels].reverse();
  const top = sortRaid(data.items.filter((i) => i.type === "RISK" && i.status !== "CLOSED")).slice(0, 5);

  return (
    <div className="grid gap-4 @3xl:grid-cols-2 lg:gap-5">
      <Card title={t("matrixTitle")} hint={t("matrixHint")}>
        <div className="flex flex-1 items-center gap-1">
          <span className="rotate-180 text-center text-caption font-medium text-ink-secondary [writing-mode:vertical-rl]">{t("probability")}</span>
          <table className="w-full table-fixed text-caption text-ink-secondary">
            <caption className="sr-only">{t("matrixTitle")}</caption>
            <tbody>
              {levels.map((p, row) => (
                <tr key={p}>
                  <th scope="row" className="pr-1 text-right font-medium wrap-anywhere">{t(`level.${p}`)}</th>
                  {impactLevels.map((s, col) => {
                    const score = LEVEL_VALUE[p] * LEVEL_VALUE[s];
                    const n = matrix[row][col];
                    return (
                      <td key={s} className="p-0.5">
                        <span
                          className={cn("flex h-11 items-center justify-center rounded-md border text-body font-semibold tabular-nums", scoreCell(score), n === 0 && "opacity-50")}
                          title={`${t(`level.${p}`)} × ${t(`level.${s}`)} = ${score}`}
                        >
                          {n || <span className="sr-only">0</span>}
                        </span>
                      </td>
                    );
                  })}
                </tr>
              ))}
              <tr>
                <td />
                {impactLevels.map(s => (
                  <th key={s} scope="col" className="pt-1 align-top font-medium wrap-anywhere">{t(`level.${s}`)}</th>
                ))}
              </tr>
              <tr>
                <td />
                <td colSpan={4} className="pt-1 text-center font-medium">{t("impactAxis")}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </Card>
      <Card title={t("topRisks")}>
        {top.length === 0 ? (
          <p className="text-sm text-ink-secondary">{t("noOpenRisks")}</p>
        ) : (
          <ul className="-mx-2 flex flex-1 flex-col justify-evenly divide-y">
            {top.map(i => (
              <li key={i.id}>
                <button
                  type="button"
                  onClick={() => onOpen(i)}
                  className="flex w-full cursor-pointer items-center gap-3 rounded-md p-2 text-left text-sm hover:bg-row-hover focus-visible:outline-2 focus-visible:outline-ring"
                >
                  <span className={cn("grid size-8 shrink-0 place-items-center rounded-lg border font-semibold tabular-nums", scoreCell(i.score))}>{i.score}</span>
                  <span className="min-w-0 flex-1 wrap-anywhere">
                    <span className="block font-medium">{i.title}</span>
                    <span className="text-caption text-ink-secondary">
                      {i.owner ?? t("noOwner")}
                      {i.escalated && ` · ${t("escalatedTag")}`}
                      {" · "}
                      <span className={i.overdue ? "text-danger" : undefined}>
                        {i.dueDate ? t(i.overdue ? "overdueSince" : "due", { date: formatDate(i.dueDate, locale) }) : t("noDueDate")}
                      </span>
                    </span>
                  </span>
                  <ChevronRight className="size-4 shrink-0 text-ink-secondary" aria-hidden />
                </button>
              </li>
            ))}
          </ul>
        )}
        <div className="mt-auto flex flex-col gap-2 border-t pt-3">
          <div className="flex items-center justify-between gap-2 text-sm">
            {t("coverageTitle")}
            <span className="font-semibold tabular-nums whitespace-nowrap">{formatPercent(data.summary.responseCoverage, "ratio", locale, 0)}</span>
          </div>
          <Meter value={data.summary.responseCoverage} />
        </div>
      </Card>
    </div>
  );
}

function IssueCharts({ data }: { data: ProjectRisks }) {
  const t = useTranslations("projects.risks");
  const locale = useLocale();
  return (
    <div className="grid gap-4 @3xl:grid-cols-2 lg:gap-5">
      <Card title={t("resolutionTitle")} hint={t("resolutionHint")}>
        <div className="flex flex-1 flex-col justify-center gap-4">
          <p className="text-3xl font-semibold tabular-nums">{formatPercent(data.summary.issueResolutionRate, "ratio", locale, 0)}</p>
          <Meter value={data.summary.issueResolutionRate} />
        </div>
      </Card>
      <DimensionsCard data={data} />
    </div>
  );
}

function ImpactCharts({ data }: { data: ProjectRisks }) {
  const t = useTranslations("projects.risks");
  const health = (["ON_TRACK", "AT_RISK", "DELAYED", "BLOCKED"] as const).map((h) => ({ h, n: data.summary.deliveryImpact[h] }));
  const total = health.reduce((s, x) => s + x.n, 0);
  return (
    <div className="grid gap-4 @3xl:grid-cols-2 lg:gap-5">
      <Card title={t("deliveryTitle")} hint={t("deliveryHint")}>
        <div className="mt-2 flex h-3 overflow-hidden rounded-full bg-muted" aria-hidden>
          {total > 0 && health.map(({ h, n }) => (n > 0 ? <div key={h} className={HEALTH_BAR[h]} style={{ width: `${(n / total) * 100}%` }} /> : null))}
        </div>
        <ul className="grid flex-1 items-center gap-2 text-body @sm:grid-cols-2">
          {health.map(({ h, n }) => (
            <li key={h} className="inline-flex items-center gap-2">
              <span className={cn("size-2.5 shrink-0 rounded-sm", HEALTH_BAR[h])} aria-hidden />
              {t(`health.${h}`)} <span className="tabular-nums text-ink-secondary">{n}</span>
            </li>
          ))}
        </ul>
      </Card>
      <DimensionsCard data={data} />
    </div>
  );
}

function DimensionsCard({ data }: { data: ProjectRisks }) {
  const t = useTranslations("projects.risks");
  const max = Math.max(1, ...impactAreas.map((a) => data.summary.impactDimensions[a]));
  return (
    <Card title={t("dimensionsTitle")}>
      <ul className="flex flex-col gap-2">
        {impactAreas.map((a) => (
          <li key={a} className="grid grid-cols-[6rem_1fr_2rem] items-center gap-2 text-body">
            <span>{t(`area.${a}`)}</span>
            <div className="h-2 overflow-hidden rounded-full bg-muted" aria-hidden>
              <div className="h-full bg-primary" style={{ width: `${(data.summary.impactDimensions[a] / max) * 100}%` }} />
            </div>
            <span className="text-right tabular-nums text-ink-secondary">{data.summary.impactDimensions[a]}</span>
          </li>
        ))}
      </ul>
    </Card>
  );
}

function Meter({ value }: { value: number }) {
  return (
    <div className="h-2 w-full overflow-hidden rounded-full bg-muted" aria-hidden>
      <div className="h-full bg-primary" style={{ width: `${Math.max(0, Math.min(1, value)) * 100}%` }} />
    </div>
  );
}

function Card({ title, hint, className, children }: { title: string; hint?: string; className?: string; children: ReactNode }) {
  return (
    <section className={cn("flex min-w-0 flex-col gap-3 rounded-lg border bg-card p-4 xl:p-5", className)}>
      <div>
        <h2 className="text-card-title font-semibold">{title}</h2>
        {hint && <p className="mt-1 text-caption text-ink-secondary">{hint}</p>}
      </div>
      {children}
    </section>
  );
}
