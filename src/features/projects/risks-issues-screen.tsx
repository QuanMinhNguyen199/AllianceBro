"use client";

import { Button, Select, Table } from "@mantine/core";
import { Plus, X } from "lucide-react";
import { useState, type ReactNode } from "react";
import { useLocale, useTranslations } from "next-intl";
import type { DataTableColumn } from "@/components/shared/data-table/data-table";
import { InboxTable } from "@/components/shared/data-table/inbox-table";
import { RowOpener } from "@/components/shared/data-table/row-actions";
import { FlaggedDate } from "@/components/shared/display/flagged-date";
import { StatusBadge, type StatusTone } from "@/components/shared/display/status-badge";
import { EmptyState } from "@/components/shared/feedback/empty-state";
import { InboxFilters } from "@/components/shared/filters/filter-bar";
import { PageTabs } from "@/components/page-tabs";
import { EMPTY_VALUE, formatDate, formatPercent } from "@/lib/formatters";
import { cn } from "@/lib/utils";
import type { ProjectSummary } from "./model";
import {
  filterImpacts,
  filterRaid,
  impactAreas,
  levels,
  riskMatrix,
  sortImpacts,
  sortRaid,
  type DeliveryHealth,
  type LevelFilter,
  type ProjectRisks,
  type RaidInput,
  type RaidItem,
  type RaidTab,
  type RaidType,
  type StatusFilter,
  type TaskImpact,
} from "./risk-model";
import { ProjectHeader } from "./components/project-header";
import type { BudgetChangeAccess } from "./components/budget-change-button";
import { RaidDetailDialog, type RaidDetailWrites } from "./components/raid-detail-dialog";
import { RaidForm } from "./components/raid-form";
import { Section } from "@/components/shared/display/section";
import { noOrphan } from "@/lib/no-orphan";

const PAGE_SIZE = 10;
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

  const rows = tab === "impact" ? [] : sortRaid(filterRaid(data.items, tab, search, status, level));
  const impacts = tab === "impact" ? sortImpacts(filterImpacts(data.impacts, search)) : [];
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
    <PageTabs
      scope={selected.code}
      header={
        <ProjectHeader
          title={t("title")}
          projects={projects}
          selected={selected}
          onSelect={onSelect}
          facts={[
            ...(reviewsOverdue > 0 ? [{ label: t("factReviews"), value: <span className="text-danger">{reviewsOverdue}</span> }] : []),
            ...(resolutionOverdue > 0 ? [{ label: t("factResolutions"), value: <span className="text-danger">{resolutionOverdue}</span> }] : []),
          ]}
          actions={
            writes && (
              <Button
                variant={form ? "default" : "filled"}
                onClick={() => {
                  setMessage(null);
                  setForm(form ? null : formType);
                }}
                size="md"
                leftSection={form ? <X aria-hidden /> : <Plus aria-hidden />}
              >
                {form ? t("edit.closeForm") : t(formType === "RISK" ? "edit.addRisk" : "edit.addIssue")}
              </Button>
            )
          }
        />
      }
      label={t("title")}
      tabs={[
        { value: "risk", label: t("tabRisk") },
        { value: "issue", label: t("tabIssue") },
        { value: "impact", label: t("tabImpact") },
        { value: "escalation", label: t("tabEscalation") },
      ]}
      value={tab}
      onChange={(next) => {
        resetPage(setTab)(next as RaidTab);
        document.getElementById("main-content")?.scrollTo({ top: 0 });
      }}
    >
      <div className="@container flex min-w-0 flex-col gap-4 lg:gap-5">
        {message && (
          <p role="status" className="rounded-lg border border-success-border bg-success-subtle px-4 py-3 text-body text-success">
            {message}
          </p>
        )}
        {writes && form && <RaidForm key={form} code={selected.code} type={form} people={data.people} tasks={data.openTasks} onSave={add} onCancel={() => setForm(null)} />}

        <InboxFilters
          search={search}
          onSearchChange={resetPage(setSearch)}
          searchPlaceholder={t(tab === "impact" ? "searchImpact" : "search")}
        >
          {tab !== "impact" && (
            <>
              <Select
                aria-label={t("statusLabel")}
                className="w-44 max-sm:w-full"
                data={(["ALL", "ACTIVE", "CLOSED"] as const).map(s => ({ value: s, label: t(`statusFilter.${s}`) }))}
                value={status}
                onChange={v => v && resetPage(setStatus)(v as StatusFilter)}
              />
              <Select
                aria-label={t("levelLabel")}
                className="w-44 max-sm:w-full"
                data={[
                  { value: "ALL", label: t("levelAll") },
                  ...levels.map(l => ({ value: l, label: t(`level.${l}`) })),
                ]}
                value={level}
                onChange={v => v && resetPage(setLevel)(v as LevelFilter)}
              />
            </>
          )}
        </InboxFilters>

        {tab === "impact" ? (
          <InboxTable
            {...pagination}
            title={t("impactTableTitle")}
            columns={impactColumns(t, data.items, onOpen)}
            rows={slice(impacts)}
            getRowId={i => i.id}
            empty={<EmptyState variant={search ? "no-results" : "no-data"} title={search ? undefined : t("impactEmpty")} />}
          />
        ) : (
          <RaidTable
            {...pagination}
            tab={tab}
            status={status}
            rows={slice(rows)}
            onOpen={onOpen}
            filtered={search !== "" || status !== "ALL" || level !== "ALL"}
          />
        )}

        {tab === "risk" && <RiskCharts data={data} />}
        {tab === "issue" && <IssueCharts data={data} />}
        {tab === "impact" && <ImpactCharts data={data} />}
        {open && <RaidDetailDialog key={open.id} item={open} writes={writes} budgetChange={budgetChange} onClose={() => setOpenId(null)} />}
      </div>
    </PageTabs>
  );
}

interface RaidTableProps {
  rows: RaidItem[];
  tab: Exclude<RaidTab, "impact">;
  status: StatusFilter;
  onOpen: (item: RaidItem) => void;
  filtered: boolean;
  page: number;
  pageSize: number;
  total: number;
  onPageChange: (page: number) => void;
}

const cellText = (value: ReactNode) => (typeof value === "string" ? noOrphan(value) : value);

// InboxTable stacks cells on narrow screens, where column headings are hidden.
function labeled<T>(columns: DataTableColumn<T>[]) {
  return columns.map((col): DataTableColumn<T> => {
    const showLabel = col.id !== "title";
    return {
      ...col,
      className: cn(
        "max-w-full wrap-anywhere @3xl:whitespace-normal @3xl:[overflow-wrap:normal]",
        showLabel && "w-full @3xl:w-auto",
        col.className,
      ),
      cell: showLabel ? row => (
        <div className="@max-3xl:grid @max-3xl:grid-cols-[40%_1fr] @max-3xl:items-start @max-3xl:gap-2">
          <span className="text-caption text-ink-secondary @3xl:hidden">{col.header}</span>
          <div className="min-w-0">{cellText(col.cell(row))}</div>
        </div>
      ) : col.cell,
    };
  });
}

function RaidTable({ rows, tab, status, onOpen, filtered, ...pagination }: RaidTableProps) {
  const t = useTranslations("projects.risks");
  const locale = useLocale();
  const issue = tab === "issue";
  const escalations = tab === "escalation";
  const columns: DataTableColumn<RaidItem>[] = [
    {
      id: "title",
      header: t(issue ? "colIssue" : escalations ? "colRecord" : "colRisk"),
      className: "w-full @3xl:w-[38%]",
      cell: i => <RowOpener aria-haspopup="dialog" onClick={() => onOpen(i)}>{i.title}</RowOpener>,
    },
    {
      id: "score",
      header: t(issue ? "colSeverity" : "colScore"),
      className: "@min-[60rem]:whitespace-nowrap",
      cell: i => i.type === "RISK" ? (
        <span className={cn("inline-flex rounded-full border px-2 text-caption font-medium whitespace-nowrap", i.score >= 4 ? scoreCell(i.score) : "bg-card")}>
          {t("scoreValue", { score: i.score, level: t(`level.${i.scoreLevel}`) })}
        </span>
      ) : t(`level.${i.severity}`),
    },
    // The status filter says it once when only closed items are listed.
    ...(status === "CLOSED" ? [] : [{ id: "status", header: t("colStatus"), className: "@min-[60rem]:whitespace-nowrap", cell: (i: RaidItem) => t(`raidStatus.${i.status}`) }]),
    {
      id: "due",
      header: t("colDue"),
      cell: i => i.dueDate
        ? <FlaggedDate date={formatDate(i.dueDate, locale)} {...(i.overdue ? { status: t("overdueTag"), tone: "danger" } : {})} />
        : t("noDueDate"),
    },
    { id: "owner", header: t("colOwner"), className: "@min-[60rem]:whitespace-nowrap", cell: i => i.owner ?? EMPTY_VALUE },
    ...(escalations ? [{ id: "type", header: t("edit.colType"), className: "@3xl:whitespace-nowrap", cell: (i: RaidItem) => t(`edit.type.${i.type}`) }] : []),
    { id: "code", header: t("colCode"), className: "whitespace-nowrap @3xl:whitespace-nowrap", cell: i => i.key },
  ];
  return (
    <InboxTable
      {...pagination}
      title={t(issue ? "issueTableTitle" : escalations ? "escalationTableTitle" : "riskTableTitle")}
      columns={labeled(columns)}
      rows={rows}
      getRowId={i => i.id}
      empty={
        <EmptyState
          variant={filtered ? "no-results" : "no-data"}
          title={filtered ? undefined : t(issue ? "issuesEmpty" : escalations ? "escalationsEmpty" : "risksEmpty")}
        />
      }
    />
  );
}

function impactColumns(t: ReturnType<typeof useTranslations<"projects.risks">>, items: RaidItem[], onOpen: (item: RaidItem) => void) {
  const source = (key: string) => {
    const item = items.find(i => i.key === key);
    return item
      ? <RowOpener key={key} aria-haspopup="dialog" className="whitespace-nowrap" onClick={() => onOpen(item)}>{key}</RowOpener>
      : <span key={key}>{key}</span>;
  };
  return labeled<TaskImpact>([
    {
      id: "title",
      header: t("colTask"),
      className: "w-full @3xl:w-1/4",
      cell: i => <span className="font-medium">{noOrphan(i.task)}</span>,
    },
    { id: "health", header: t("colHealth"), className: "@3xl:whitespace-nowrap", cell: i => <StatusBadge label={t(`health.${i.health}`)} tone={HEALTH_TONE[i.health]} /> },
    { id: "sources", header: t("colSources"), cell: i => <span className="flex flex-wrap gap-x-3">{i.sources.map(source)}</span> },
    { id: "impact", header: t("colImpact"), cell: i => i.impact },
    { id: "origin", header: t("colOrigin"), className: "@3xl:whitespace-nowrap", cell: i => t(`origin.${i.origin}`) },
    { id: "wbs", header: "WBS", className: "whitespace-nowrap", cell: i => i.wbs },
  ]);
}

function RiskCharts({ data }: { data: ProjectRisks }) {
  const t = useTranslations("projects.risks");
  const locale = useLocale();
  const matrix = riskMatrix(data.items);
  const impactLevels = [...levels].reverse();

  return (
    <div className="grid gap-4 @3xl:grid-cols-2 lg:gap-5">
      <Section title={t("matrixTitle")}>
        <div className="flex flex-1 items-center gap-1">
          <span className="rotate-180 text-center text-caption font-medium text-ink-secondary [writing-mode:vertical-rl]">{t("probability")}</span>
          <Table withRowBorders={false} highlightOnHover={false} className="w-full table-fixed text-caption text-ink-secondary">
            <caption className="sr-only">{t("matrixTitle")}</caption>
            <colgroup><col className="w-[88px]" /></colgroup>
            <Table.Tbody>
              {levels.map((p, row) => (
                <Table.Tr key={p}>
                  <Table.Th scope="row" className="h-auto py-0 pr-1 pl-0 text-right">{t(`level.${p}`)}</Table.Th>
                  {impactLevels.map((s, col) => {
                    const score = LEVEL_VALUE[p] * LEVEL_VALUE[s];
                    const n = matrix[row][col];
                    return (
                      <Table.Td key={s} className="p-0.5">
                        <span
                          className={cn("flex h-11 items-center justify-center rounded-md border text-body font-semibold tabular-nums", scoreCell(score), n === 0 && "opacity-50")}
                          title={`${t(`level.${p}`)} × ${t(`level.${s}`)} = ${score}`}
                        >
                          {n || <span className="sr-only">0</span>}
                        </span>
                      </Table.Td>
                    );
                  })}
                </Table.Tr>
              ))}
              <Table.Tr>
                <Table.Td />
                {impactLevels.map(s => (
                  <Table.Th key={s} scope="col" className="h-auto pt-1 text-center align-top"><span className="@max-md:inline-block @max-md:[writing-mode:vertical-rl]">{t(`level.${s}`)}</span></Table.Th>
                ))}
              </Table.Tr>
              <Table.Tr>
                <Table.Td />
                <Table.Td colSpan={4} className="py-0 pt-1 text-center font-medium">{t("impactAxis")}</Table.Td>
              </Table.Tr>
            </Table.Tbody>
          </Table>
        </div>
      </Section>
      <Section title={t("coverageTitle")}>
        <div className="flex flex-1 flex-col justify-center gap-4">
          <p className="text-3xl font-semibold tabular-nums">{formatPercent(data.summary.responseCoverage, "ratio", locale, 0)}</p>
          <Meter value={data.summary.responseCoverage} />
        </div>
      </Section>
    </div>
  );
}

function IssueCharts({ data }: { data: ProjectRisks }) {
  const t = useTranslations("projects.risks");
  const locale = useLocale();
  return (
    <div className="grid gap-4 @3xl:grid-cols-2 lg:gap-5">
      <Section title={t("resolutionTitle")}>
        <div className="flex flex-1 flex-col justify-center gap-4">
          <p className="text-3xl font-semibold tabular-nums">{formatPercent(data.summary.issueResolutionRate, "ratio", locale, 0)}</p>
          <Meter value={data.summary.issueResolutionRate} />
        </div>
      </Section>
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
      <Section title={t("deliveryTitle")}>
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
      </Section>
      <DimensionsCard data={data} />
    </div>
  );
}

function DimensionsCard({ data }: { data: ProjectRisks }) {
  const t = useTranslations("projects.risks");
  const max = Math.max(1, ...impactAreas.map((a) => data.summary.impactDimensions[a]));
  return (
    <Section title={t("dimensionsTitle")}>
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
    </Section>
  );
}

function Meter({ value }: { value: number }) {
  return (
    <div className="h-2 w-full overflow-hidden rounded-full bg-muted" aria-hidden>
      <div className="h-full bg-primary" style={{ width: `${Math.max(0, Math.min(1, value)) * 100}%` }} />
    </div>
  );
}
