"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowDown, ArrowUp, ChevronDown, ChevronRight, Rocket } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { Pagination } from "@/components/shared/data-table/pagination";
import { RowAction } from "@/components/shared/data-table/inbox-table";
import { StatCard, StatStrip } from "@/components/shared/display/stat-card";
import { StatusBadge } from "@/components/shared/display/status-badge";
import { EmptyState } from "@/components/shared/feedback/empty-state";
import { InboxFilters } from "@/components/shared/filters/filter-bar";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { EMPTY_VALUE, formatDate, formatMoney, formatNumber, formatPercent } from "@/lib/formatters";
import { cn } from "@/lib/utils";
import {
  groupProjects,
  indicatorKeys,
  lifecycleFilters,
  matchesLifecycle,
  matchesSearch,
  sortAttention,
  type AttentionItem,
  type GroupBy,
  type LifecycleFilter,
  type ProjectOverview as ProjectOverviewData,
  type ProjectRow,
} from "./model";
import type { ClosureInfo, ClosureRecord } from "./lifecycle-model";
import { ClosurePanel } from "./components/closure-panel";
import { milestoneTone, ragTone, scoreTone } from "./tones";
import { DataTable, type DataTableColumn } from "@/components/shared/data-table/data-table";
import { Section } from "@/components/shared/display/section";
import { noOrphan } from "@/lib/no-orphan";

const ATTENTION_SIZE = 5;

export const projectHref = (screen: "plan" | "status", code: string) => `/projects/${screen}?project=${encodeURIComponent(code)}`;

export interface OverviewClosure {
  // projects that already have an open closure request
  requested: string[];
  infoOf: (code: string) => ClosureInfo | null;
  // undefined for users who cannot request a closure; returns false when nothing was saved
  onSubmit?: (record: ClosureRecord) => boolean;
}

// focus = the project code from ?project=, e.g. when opened from the Board decision screen
export function ProjectOverview({ data, closure, focus = null }: { data: ProjectOverviewData; closure?: OverviewClosure; focus?: string | null }) {
  const t = useTranslations("projects.overview");
  const tc = useTranslations("projects");
  const locale = useLocale();
  const { kpis } = data;
  const [closing, setClosing] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const closingInfo = closing ? (closure?.infoOf(closing) ?? null) : null;

  function submitClosure(record: ClosureRecord) {
    if (!closure?.onSubmit?.(record)) return false;
    setClosing(null);
    setNotice(tc("closure.sent"));
    return true;
  }

  return (
    <div className="@container flex flex-col gap-5 lg:gap-6">
      <h1 className="sr-only">{t("title")}</h1>
      {notice && (
        <p role="status" className="rounded-lg border border-success-border bg-success-subtle px-4 py-3 text-body text-success">
          {notice}
        </p>
      )}

      {closingInfo && closure?.onSubmit && <ClosurePanel key={closingInfo.code} info={closingInfo} onSubmit={submitClosure} onCancel={() => setClosing(null)} />}

      <StatStrip>
        <StatCard label={t("kpiReports")} value={formatNumber(kpis.statusReportsDue, locale)} />
        <StatCard label={t("kpiMilestones")} value={formatNumber(kpis.milestonesIn30Days, locale)} />
        <StatCard label={t("kpiTasks")} value={formatNumber(kpis.overdueTasks, locale)} />
        <StatCard label={t("kpiBookings")} value={formatNumber(kpis.bookingRequests, locale)} />
      </StatStrip>

      <div className="grid items-start gap-4 @min-[65rem]:grid-cols-3">
        <AttentionCard items={data.attention} awaitingKickoff={data.awaitingKickoff} />
        <UpcomingCard data={data} />
      </div>
      <ProjectsTable rows={data.projects} focus={focus} requested={closure?.requested ?? []} onClose={closure?.onSubmit ? setClosing : undefined} />
      <IndicatorsCard data={data} />
    </div>
  );
}

function AttentionCard({ items, awaitingKickoff }: { items: AttentionItem[]; awaitingKickoff: number }) {
  const t = useTranslations("projects.overview");
  const locale = useLocale();
  const [page, setPage] = useState(1);
  const sorted = sortAttention(items);

  return (
    <Section
      title={t("attentionTitle")}
      className="@min-[65rem]:col-span-2"
      actions={
        awaitingKickoff > 0 && (
          <Button asChild className="h-control">
            <Link href="/projects/kickoff"><Rocket aria-hidden />{t("kickoffAction")}</Link>
          </Button>
        )
      }
    >
      {sorted.length === 0 ? (
        <EmptyState title={t("attentionEmpty")} />
      ) : (
        <div>
          <ul className="divide-y">
            {sorted.slice((page - 1) * ATTENTION_SIZE, page * ATTENTION_SIZE).map((i) => (
              <li key={i.id} className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-1 py-2.5 text-sm @xl:grid-cols-[4.5rem_12rem_1fr_6rem] @xl:items-center">
                <Link href={projectHref("plan", i.projectCode)} className="font-semibold text-primary hover:underline">{i.projectCode}</Link>
                <StatusBadge label={t(`alert.${i.kind}`)} tone={i.severity === 1 ? "danger" : "warning"} className="@max-xl:order-first @max-xl:col-span-2" />
                <span className="wrap-anywhere @max-xl:order-last @max-xl:col-span-2">{noOrphan(i.message)}</span>
                <span className="text-right whitespace-nowrap tabular-nums text-muted-foreground">{i.when ? formatDate(i.when, locale) : ""}</span>
              </li>
            ))}
          </ul>
          {sorted.length > ATTENTION_SIZE && <Pagination page={page} pageSize={ATTENTION_SIZE} total={sorted.length} onPageChange={setPage} />}
        </div>
      )}
    </Section>
  );
}

function ProjectsTable({ rows, focus, requested, onClose }: { rows: ProjectRow[]; focus: string | null; requested: string[]; onClose?: (code: string) => void }) {
  const t = useTranslations("projects");
  const locale = useLocale();
  const money = (v: number) => formatMoney(v, "EUR", locale);
  const [groupBy, setGroupBy] = useState<GroupBy>("portfolio");
  // Opened for one project: search for it across every lifecycle, like PMDash.
  const [search, setSearch] = useState(focus ?? "");
  const [lifecycle, setLifecycle] = useState<LifecycleFilter>(focus ? "ALL" : "ACTIVE");
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set());

  const filtered = rows.filter((r) => matchesLifecycle(r, lifecycle) && matchesSearch(r, search));
  const groups = groupProjects(filtered, groupBy);
  // Reset collapsed groups when the result set changes, keeping the toggles usable while filtering.
  function searchProjects(value: string) {
    setSearch(value);
    setCollapsed(new Set());
  }
  const toggle = (key: string) =>
    setCollapsed((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });

  const headers = [
    t("overview.colCode"),
    t("overview.colProject"),
    t("overview.colPhase"),
    t("overview.colHealth"),
    t("overview.colBudget"),
    t("overview.colSpend"),
    t("overview.colMilestone"),
    t("overview.colDue"),
    t("overview.colRisks"),
    t("overview.colAction"),
  ];

  return (
    <section className="flex flex-col gap-4" aria-label={t("overview.projectsTitle")}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex max-w-full gap-1 rounded-lg bg-muted p-1" role="group" aria-label={t("overview.projectsTitle")}>
          {(["portfolio", "deliveryModel"] as const).map((g) => (
            <Button
              key={g}
              variant="ghost"
              className="flex-1 aria-pressed:bg-card aria-pressed:text-primary aria-pressed:shadow-sm"
              aria-pressed={groupBy === g}
              onClick={() => { setGroupBy(g); setCollapsed(new Set()); }}
            >
              {t(g === "portfolio" ? "overview.groupByPortfolio" : "overview.groupByModel")}
            </Button>
          ))}
        </div>
        <InboxFilters className="w-full @min-[53rem]:w-auto @min-[53rem]:flex-1" search={search} onSearchChange={searchProjects} searchPlaceholder={t("overview.search")}>
          <Select value={lifecycle} onValueChange={(v) => { setLifecycle(v as LifecycleFilter); setCollapsed(new Set()); }}>
            <SelectTrigger className="w-full bg-card data-[size=default]:h-control sm:w-48" aria-label={t("overview.lifecycleLabel")}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {lifecycleFilters.map((f) => (
                <SelectItem key={f} value={f}>{t(`overview.lifecycleFilter.${f}`)}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </InboxFilters>
      </div>
      <div className="@container min-w-0">
        {groups.length === 0 ? (
          <EmptyState variant="no-results" title={t("overview.projectsEmpty")} />
        ) : (
            <Table className="overflow-hidden border-b @max-4xl:block @max-4xl:[&_tbody]:block [&_tr>*]:px-2">
              <caption className="sr-only">{t("overview.projectsTitle")}</caption>
              <TableHeader className="@max-4xl:sr-only [&_th]:text-muted-foreground">
                <TableRow className="border-0 hover:bg-transparent">
                  {headers.map((h, i) => (
                    <TableHead key={h} className={cn("whitespace-nowrap", (i === 4 || i === 5 || i === 9) && "text-right")}>
                      {h}
                    </TableHead>
                  ))}
                </TableRow>
              </TableHeader>
              <TableBody>
                {groups.map((g) => {
                  const open = !collapsed.has(g.key);
                  const Icon = open ? ChevronDown : ChevronRight;
                  return [
                    <TableRow key={`group-${g.key}`} className="bg-muted hover:bg-muted has-aria-expanded:bg-muted @max-4xl:flex @max-4xl:flex-wrap @max-4xl:items-center">
                      <TableCell colSpan={3} className="@max-4xl:flex-1 @max-md:w-full @max-md:flex-none">
                        <button
                          type="button"
                          aria-expanded={open}
                          aria-label={`${t(open ? "overview.collapseGroup" : "overview.expandGroup")}: ${g.key}`}
                          onClick={() => toggle(g.key)}
                          className="flex w-full cursor-pointer flex-wrap items-center gap-2 rounded-sm py-1 text-left whitespace-normal break-words text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        >
                          <Icon className="size-4 shrink-0 text-muted-foreground" aria-hidden />
                          <span className="font-semibold">{g.key}</span>
                        </button>
                      </TableCell>
                      <TableCell>
                        <HealthBadge rag={g.health} />
                      </TableCell>
                      <TableCell className="@4xl:text-right font-semibold whitespace-normal tabular-nums @4xl:whitespace-nowrap">
                        <span className="mr-1 text-caption font-normal text-ink-secondary @4xl:hidden">{t("overview.colBudget")}</span>
                        {money(g.approvedBudget)}
                      </TableCell>
                      <TableCell className="@max-4xl:hidden" />
                      <TableCell colSpan={2} className="text-sm @max-4xl:empty:hidden">
                        {g.lateMilestones > 0 && <span className="text-danger">{t("overview.groupLate", { count: g.lateMilestones })}</span>}
                      </TableCell>
                      <TableCell colSpan={2} className="@max-4xl:hidden" />
                    </TableRow>,
                    ...(open ? g.rows.map((r) => <ProjectRowView key={r.code} row={r} requested={requested.includes(r.code)} onClose={onClose} />) : []),
                  ];
                })}
              </TableBody>
            </Table>
        )}
      </div>
    </section>
  );
}

const fieldLabel = "mb-1 block text-caption text-muted-foreground @4xl:hidden";

function ProjectRowView({ row: r, requested, onClose }: { row: ProjectRow; requested: boolean; onClose?: (code: string) => void }) {
  const t = useTranslations("projects");
  const locale = useLocale();
  const money = (v: number) => formatMoney(v, "EUR", locale);

  return (
    <TableRow className="hover:bg-row-hover @max-4xl:grid @max-4xl:grid-cols-2 @max-4xl:items-start @max-4xl:py-2 @md:@max-4xl:grid-cols-4">
      <TableCell className="font-medium text-muted-foreground tabular-nums @max-4xl:col-span-full @max-4xl:pb-0">{r.code}</TableCell>
      <TableCell className="min-w-32 whitespace-normal @max-4xl:col-span-full">
        <Link href={projectHref("plan", r.code)} className="font-medium text-foreground hover:text-primary hover:underline">{noOrphan(r.name)}</Link>
      </TableCell>
      <TableCell className="whitespace-nowrap">
        <span className={fieldLabel}>{t("overview.colPhase")}</span>
        {t(`phase.${r.phase}`)}
      </TableCell>
      <TableCell>
        <span className={fieldLabel}>{t("overview.colHealth")}</span>
        <HealthBadge rag={r.health} />
      </TableCell>
      <TableCell className="tabular-nums @4xl:text-right">
        <span className={fieldLabel}>{t("overview.colBudget")}</span>
        {money(r.approvedBudget)}
      </TableCell>
      <TableCell className="tabular-nums @4xl:text-right">
        <span className={fieldLabel}>{t("overview.colSpend")}</span>
        <span className={cn("inline-flex items-center gap-1", r.spendSignal === "AHEAD" ? "text-danger" : r.spendSignal === "BEHIND" && "text-warning")}>
          {r.spendSignal === "AHEAD" ? <ArrowUp className="size-3.5" aria-hidden /> : r.spendSignal === "BEHIND" ? <ArrowDown className="size-3.5" aria-hidden /> : null}
          {formatPercent(r.spentRatio, "ratio", locale, 0)}
          {(r.spendSignal === "AHEAD" || r.spendSignal === "BEHIND") && <span className="sr-only">{t(`overview.alert.SPEND_${r.spendSignal}`)}</span>}
        </span>
      </TableCell>
      <TableCell className="whitespace-normal @max-4xl:col-span-2">
        <span className={fieldLabel}>{t("overview.colMilestone")}</span>
        {r.nextMilestone ? noOrphan(r.nextMilestone.name) : <span className="text-muted-foreground">{noOrphan(t(r.allMilestonesAchieved ? "overview.allAchieved" : "overview.noMilestone"))}</span>}
      </TableCell>
      <TableCell>
        <span className={fieldLabel}>{t("overview.colDue")}</span>
        {r.nextMilestone ? (
          <span title={t(`milestoneStatus.${r.nextMilestone.status}`)}>
            <StatusBadge label={formatDate(r.nextMilestone.date, locale)} tone={milestoneTone[r.nextMilestone.status]} className="tabular-nums" />
            <span className="sr-only">{t(`milestoneStatus.${r.nextMilestone.status}`)}</span>
          </span>
        ) : EMPTY_VALUE}
      </TableCell>
      <TableCell className="whitespace-nowrap tabular-nums">
        <span className={fieldLabel}>{t("overview.colRisks")}</span>
        {r.openRisks === 0 ? (
          EMPTY_VALUE
        ) : r.highRisks > 0 ? (
          <StatusBadge tone="danger" label={t("overview.risksHigh", { count: r.highRisks })} />
        ) : (
          <StatusBadge tone="warning" label={t("overview.risksOpen", { count: r.openRisks })} />
        )}
      </TableCell>
      <TableCell className="@max-4xl:col-span-full @max-4xl:py-0">
        <div className="flex items-center justify-end gap-1">
          <RowAction label={t("overview.report")} context={r.code} href={projectHref("status", r.code)} />
          {r.lifecycle === "IN_DELIVERY" && requested ? (
            <StatusBadge label={t("closure.pending")} tone="warning" />
          ) : r.lifecycle === "IN_DELIVERY" && onClose ? (
            <RowAction label={t("closure.short")} context={r.code} onClick={() => onClose(r.code)} />
          ) : null}
        </div>
      </TableCell>
    </TableRow>
  );
}

function HealthBadge({ rag }: { rag: ProjectRow["health"] }) {
  const t = useTranslations("projects.rag");
  return <StatusBadge label={t(rag ?? "NONE")} tone={rag ? ragTone[rag] : "neutral"} />;
}

function IndicatorsCard({ data }: { data: ProjectOverviewData }) {
  const t = useTranslations("projects.overview");
  const columns: DataTableColumn<ProjectOverviewData["indicators"][number]>[] = [
    { id: "code", header: t("colCode"), className: "text-muted-foreground", cell: (r) => r.code },
    { id: "name", header: t("colProject"), className: "min-w-44 whitespace-normal", cell: (r) => <span className="font-medium">{noOrphan(r.name)}</span> },
    ...indicatorKeys.map((k): DataTableColumn<ProjectOverviewData["indicators"][number]> => ({
      id: k,
      header: t(`indicator.${k}`),
      cell: (r) => <StatusBadge label={t(`score.${r.scores[k].score}`)} tone={scoreTone[r.scores[k].score]} />,
    })),
    {
      id: "reason",
      header: t("colReason"),
      className: "min-w-60 whitespace-normal",
      cell: (r) => r.scores[indicatorKeys.reduce((w, k) => (r.scores[k].score > r.scores[w].score ? k : w), indicatorKeys[0])].reason,
    },
  ];
  return (
    <Section title={t("indicatorsTitle")}>
      <DataTable caption={t("indicatorsTitle")} columns={columns} rows={data.indicators} getRowId={(r) => r.code} empty={<EmptyState title={t("indicatorsEmpty")} />} />
    </Section>
  );
}

function UpcomingCard({ data }: { data: ProjectOverviewData }) {
  const t = useTranslations("projects");
  const locale = useLocale();
  return (
    <Section title={t("overview.upcomingTitle")}>
      {data.upcoming.length === 0 ? (
        <EmptyState title={t("overview.upcomingEmpty")} />
      ) : (
        <ul className="divide-y">
          {[...data.upcoming]
            .sort((a, b) => a.date.localeCompare(b.date))
            .map((m) => (
              <li key={m.id} className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1 py-2.5 text-sm">
                <span className="wrap-anywhere">{noOrphan(`${m.projectCode} · ${m.name}`)}</span>
                <span title={t(`milestoneStatus.${m.status}`)}>
                  <StatusBadge label={formatDate(m.date, locale)} tone={milestoneTone[m.status]} className="tabular-nums" />
                  <span className="sr-only">{t(`milestoneStatus.${m.status}`)}</span>
                </span>
              </li>
            ))}
        </ul>
      )}
    </Section>
  );
}
