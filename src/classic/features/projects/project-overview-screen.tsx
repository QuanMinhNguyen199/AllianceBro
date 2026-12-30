"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { CalendarClock, ChevronDown, ChevronRight, ClipboardList, FileChartColumn, FileWarning, FolderCheck, ListTree, PanelsTopLeft, Rocket, TriangleAlert, UserRoundSearch } from "lucide-react";
import { useLocale, useTranslations } from "@/classic/i18n";
import { Pagination } from "@/classic/components/shared/data-table/pagination";
import { Tooltip } from "radix-ui";
import { TableAction } from "@/classic/components/shared/data-table/inbox-table";
import { StatCard } from "@/classic/components/shared/display/stat-card";
import { StatusBadge } from "@/classic/components/shared/display/status-badge";
import { EmptyState } from "@/classic/components/shared/feedback/empty-state";
import { InboxFilters } from "@/classic/components/shared/filters/filter-bar";
import { Button } from "@/classic/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/classic/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/classic/components/ui/table";
import { EMPTY_VALUE, formatDate, formatMoney, formatMonthYear, formatNumber, formatPercent } from "@/lib/formatters";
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
} from "@/features/projects/model";
import type { ClosureInfo, ClosureRecord } from "@/features/projects/lifecycle-model";
import { ClosurePanel } from "./components/closure-panel";
import { milestoneTone, phaseTone, ragTone, scoreTone } from "@/features/projects/tones";

const PAGE_SIZE = 10;
const metricStyle = "gap-1.5 p-3 tabular-nums @lg:p-4 [&_span]:whitespace-normal [&>div]:items-start [&>div]:flex-1 [&>div>span]:text-sm @max-sm:[&_svg]:hidden [&_svg]:size-8 [&_svg]:rounded-lg [&_svg]:p-1.5";
const columnStyle = "relative h-12 whitespace-normal text-balance font-semibold text-accent-foreground not-last:after:absolute not-last:after:inset-y-1/3 not-last:after:right-0 not-last:after:w-px not-last:after:bg-primary/10";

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

      <div className="grid grid-cols-2 gap-3 @min-[52rem]:grid-cols-4 @min-[68rem]:gap-4">
        <StatCard className={cn(metricStyle, "[&_svg]:bg-warning-subtle [&_svg]:text-warning")} label={t("kpiReports")} value={formatNumber(kpis.statusReportsDue, locale)} hint={t("kpiReportsHint")} icon={FileWarning} />
        <StatCard
          label={t("kpiMilestones")}
          value={formatNumber(kpis.milestonesIn30Days, locale)}
          hint={t("kpiMilestonesHint", { atRisk: kpis.milestonesAtRisk, late: kpis.milestonesLate })}
          className={cn(metricStyle, "[&_svg]:bg-info-subtle [&_svg]:text-info")}
          icon={CalendarClock}
        />
        <StatCard
          label={t("kpiTasks")}
          value={formatNumber(kpis.overdueTasks, locale)}
          hint={t("kpiTasksHint", { blocked: kpis.blockedTasks, inProgress: kpis.inProgressTasks })}
          className={cn(metricStyle, "[&_svg]:bg-danger-subtle [&_svg]:text-danger")}
          icon={ClipboardList}
        />
        <StatCard
          label={t("kpiBookings")}
          value={formatNumber(kpis.bookingRequests, locale)}
          hint={t("kpiBookingsHint", { declined: kpis.declinedBookings })}
          className={cn(metricStyle, "[&_svg]:bg-review-subtle [&_svg]:text-review")}
          icon={UserRoundSearch}
        />
      </div>

      <AttentionCard items={data.attention} awaitingKickoff={data.awaitingKickoff} />
      <ProjectsTable rows={data.projects} focus={focus} requested={closure?.requested ?? []} onClose={closure?.onSubmit ? setClosing : undefined} />

      <div className="grid gap-4 @min-[65rem]:grid-cols-3">
        <IndicatorsCard data={data} />
        <UpcomingCard data={data} />
      </div>
    </div>
  );
}

function AttentionCard({ items, awaitingKickoff }: { items: AttentionItem[]; awaitingKickoff: number }) {
  const tc = useTranslations("projects.kickoff");
  const t = useTranslations("projects.overview");
  const locale = useLocale();
  const [open, setOpen] = useState(false);
  const [page, setPage] = useState(1);
  const sorted = sortAttention(items);
  const critical = sorted.filter((i) => i.severity === 1).length;
  const watch = sorted.length - critical;

  return (
    <Card className="gap-0 py-3 xl:py-3">
      <div className="flex flex-col gap-3 @min-[58rem]:flex-row @min-[58rem]:items-center">
        <div className="flex flex-1 flex-wrap items-center gap-2">
          <TriangleAlert className="size-4 text-warning" aria-hidden />
          <h2 className="mr-1 text-body font-semibold">{t("attentionTitle")}</h2>
          {critical > 0 && <StatusBadge label={t("attentionCritical", { count: critical })} tone="danger" />}
          {watch > 0 && <StatusBadge label={t("attentionWatch", { count: watch })} tone="warning" />}
          {sorted.length > 0 && (
            <Button variant="ghost" className="ml-auto text-primary" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
              {open ? t("attentionHide") : t("attentionShow", { count: sorted.length })}
              <ChevronDown aria-hidden className={cn("size-4", open && "rotate-180")} />
            </Button>
          )}
        </div>
        {awaitingKickoff > 0 && (
          <div role="status" className="flex flex-wrap items-center justify-between gap-3 border-t pt-3 @min-[58rem]:border-t-0 @min-[58rem]:border-l @min-[58rem]:pt-0 @min-[58rem]:pl-4">
            <span className="text-sm text-ink-secondary">{t("kickoffBanner", { count: awaitingKickoff })}</span>
            <Button asChild className="h-9">
              <Link href="/projects/kickoff"><Rocket aria-hidden />{tc("bannerAction")}</Link>
            </Button>
          </div>
        )}
      </div>
      {sorted.length === 0 ? (
        <EmptyState description={t("attentionEmpty")} />
      ) : (
        open && (
          <>
            <p className="mt-3 border-t pt-3 text-caption text-ink-secondary">{t("attentionHint")}</p>
            <ul className="mt-2 divide-y">
              {sorted.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE).map((i) => (
                <li
                  key={i.id}
                  className="grid grid-cols-1 gap-1 py-3 text-sm @2xl:grid-cols-[5rem_12rem_1fr_6rem] @2xl:items-center @2xl:gap-3"
                >
                  <span className="font-semibold text-primary">{i.projectCode}</span>
                  <span className={cn("font-medium", i.severity === 1 ? "text-danger" : "text-warning")}>{t(`alert.${i.kind}`)}</span>
                  <span className="wrap-anywhere">{i.message}</span>
                  <span className="text-caption text-ink-secondary @2xl:text-right">{i.when ? formatDate(i.when, locale) : ""}</span>
                </li>
              ))}
            </ul>
            {sorted.length > PAGE_SIZE && <Pagination page={page} pageSize={PAGE_SIZE} total={sorted.length} onPageChange={setPage} />}
          </>
        )
      )}
    </Card>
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
    t("overview.colProject"),
    t("overview.colPhase"),
    t("overview.colHealth"),
    t("overview.colBudget"),
    t("overview.colSpend"),
    t("overview.colMilestone"),
    t("overview.colRisks"),
    t("overview.colAction"),
  ];

  return (
    <section className="flex flex-col gap-4" aria-label={t("overview.projectsTitle")}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex max-w-full gap-1 rounded-lg border bg-card p-1" role="group" aria-label={t("overview.projectsTitle")}>
          {(["portfolio", "deliveryModel"] as const).map((g) => (
            <Button
              key={g}
              variant={groupBy === g ? "default" : "ghost"}
              className="h-auto min-h-8 flex-1 px-2 whitespace-normal @lg:px-3 @lg:whitespace-nowrap"
              aria-pressed={groupBy === g}
              onClick={() => { setGroupBy(g); setCollapsed(new Set()); }}
            >
              {g === "portfolio" ? <PanelsTopLeft aria-hidden /> : <ListTree aria-hidden />}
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
      <Card className="@container @max-[66rem]:px-4">
        {groups.length === 0 ? (
          <EmptyState variant="no-results" description={t("overview.projectsEmpty")} />
        ) : (
          <Tooltip.Provider delayDuration={250}>
            <Table className="overflow-hidden rounded-t-lg border-b @max-4xl:block @max-4xl:[&_tbody]:block @4xl:@max-5xl:[&_tr>*]:px-1.5 @min-[72rem]:[&_tr>*]:px-3">
              <caption className="sr-only">{t("overview.projectsTitle")}</caption>
              <TableHeader className="bg-accent @max-4xl:sr-only">
                <TableRow className="border-0 hover:bg-transparent">
                  {headers.map((h, i) => (
                    <TableHead key={h} className={cn(columnStyle, (i === 3 || i === 4) && "text-right", i === 7 && "text-center")}>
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
                    <TableRow key={`group-${g.key}`} className="bg-accent/40 hover:bg-accent has-aria-expanded:bg-accent/40 @max-4xl:flex @max-4xl:flex-wrap @max-4xl:items-center">
                      <TableCell colSpan={2} className="@max-4xl:flex-1 @max-md:w-full @max-md:flex-none">
                        <button
                          type="button"
                          aria-expanded={open}
                          aria-label={`${t(open ? "overview.collapseGroup" : "overview.expandGroup")}: ${g.key}`}
                          onClick={() => toggle(g.key)}
                          className="flex w-full cursor-pointer flex-wrap items-center gap-2 rounded-sm py-1 text-left whitespace-normal break-words text-primary outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        >
                          <Icon className="size-4 shrink-0 text-muted-foreground" aria-hidden />
                          <span className="font-semibold">{g.key}</span>
                          <span className="text-caption text-ink-secondary">{t("overview.groupCount", { count: g.rows.length })}</span>
                        </button>
                      </TableCell>
                      <TableCell>
                        <HealthBadge rag={g.health} />
                      </TableCell>
                      <TableCell className="text-right font-semibold whitespace-normal tabular-nums @4xl:whitespace-nowrap">
                        <span className="mr-1 text-caption font-normal text-ink-secondary @4xl:hidden">{t("overview.colBudget")}</span>
                        {money(g.approvedBudget)}
                      </TableCell>
                      <TableCell className="@max-4xl:hidden" />
                      <TableCell className="text-caption @max-4xl:empty:hidden">
                        {g.lateMilestones > 0 && <span className="text-danger">{t("overview.groupLate", { count: g.lateMilestones })}</span>}
                      </TableCell>
                      <TableCell colSpan={2} className="@max-4xl:hidden" />
                    </TableRow>,
                    ...(open ? g.rows.map((r) => <ProjectRowView key={r.code} row={r} groupBy={groupBy} requested={requested.includes(r.code)} onClose={onClose} />) : []),
                  ];
                })}
              </TableBody>
            </Table>
          </Tooltip.Provider>
        )}
        {groups.length > 0 && <p className="text-caption text-ink-secondary">{t("overview.groupHint")}</p>}
      </Card>
    </section>
  );
}

const fieldLabel = "mb-1 block text-caption text-ink-secondary @4xl:hidden";

function ProjectRowView({ row: r, groupBy, requested, onClose }: { row: ProjectRow; groupBy: GroupBy; requested: boolean; onClose?: (code: string) => void }) {
  const t = useTranslations("projects");
  const locale = useLocale();
  const money = (v: number) => formatMoney(v, "EUR", locale);
  const dates =
    r.start && r.end
      ? `${formatMonthYear(r.start, locale)} – ${formatMonthYear(r.end, locale)}`
      : t("overview.datesNotSet");
  const showElapsed = r.lifecycle === "IN_DELIVERY";

  return (
    <TableRow className="hover:bg-row-hover @max-4xl:grid @max-4xl:grid-cols-2 @max-4xl:items-start @max-4xl:py-2 @max-4xl:[&_td]:whitespace-normal @md:@max-4xl:grid-cols-4">
      <TableCell className="whitespace-normal @max-4xl:col-span-2 @4xl:w-[21%]">
        <div className="flex flex-col gap-0.5 wrap-anywhere">
          <span className="font-medium">{r.name}</span>
          <span className="text-caption text-ink-secondary">
            <span className="font-medium text-primary">{r.code}</span> · {groupBy === "portfolio" ? r.deliveryModel : r.portfolio}
          </span>
          <span className="text-caption text-ink-secondary">{dates}</span>
        </div>
      </TableCell>
      <TableCell>
        <StatusBadge label={t(`phase.${r.phase}`)} tone={phaseTone[r.phase]} className="whitespace-normal @4xl:whitespace-nowrap" />
      </TableCell>
      <TableCell>
        <HealthBadge rag={r.health} />
      </TableCell>
      <TableCell className="tabular-nums @4xl:text-right">
        <span className={fieldLabel}>{t("overview.colBudget")}</span>
        {money(r.approvedBudget)}
      </TableCell>
      <TableCell className="@4xl:min-w-36 @4xl:@max-5xl:text-caption">
        <span className={fieldLabel}>{t("overview.colSpend")}</span>
        <div className="flex flex-col gap-1 @4xl:items-end">
          <span className="tabular-nums">
            {money(r.actualSpend)} <span className="text-ink-secondary">({formatPercent(r.spentRatio, "ratio", locale, 0)})</span>
          </span>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted" aria-hidden>
            <div
              className={cn("h-full", r.spendSignal === "AHEAD" ? "bg-danger" : r.spendSignal === "BEHIND" ? "bg-warning" : "bg-primary")}
              style={{ width: `${Math.min(1, r.spentRatio) * 100}%` }}
            />
          </div>
          <span className="text-caption text-ink-secondary">
            {showElapsed ? t("overview.elapsed", { ratio: formatPercent(r.elapsedRatio, "ratio", locale, 0) }) : t(`lifecycle.${r.lifecycle}`)}
          </span>
        </div>
      </TableCell>
      <TableCell className="whitespace-normal @4xl:w-[13%] @min-[72rem]:w-[16%]">
        <span className={fieldLabel}>{t("overview.colMilestone")}</span>
        {r.nextMilestone ? (
          <div className="flex flex-col items-start gap-1">
            <span>{r.nextMilestone.name}</span>
            <span className="flex flex-wrap items-center gap-1.5 text-caption text-ink-secondary">
              {formatDate(r.nextMilestone.date, locale)}
              <StatusBadge label={t(`milestoneStatus.${r.nextMilestone.status}`)} tone={milestoneTone[r.nextMilestone.status]} />
            </span>
          </div>
        ) : (
          <span className="text-ink-secondary">{t(r.allMilestonesAchieved ? "overview.allAchieved" : "overview.noMilestone")}</span>
        )}
      </TableCell>
      <TableCell>
        <span className={fieldLabel}>{t("overview.colRisks")}</span>
        {r.openRisks === 0 ? (
          EMPTY_VALUE
        ) : (
          <StatusBadge
            className="whitespace-normal @4xl:whitespace-nowrap"
            tone={r.highRisks > 0 ? "danger" : "warning"}
            label={[t("overview.risksOpen", { count: r.openRisks }), r.highRisks > 0 ? t("overview.risksHigh", { count: r.highRisks }) : null]
              .filter(Boolean)
              .join(" · ")}
          />
        )}
      </TableCell>
      <TableCell className="@max-4xl:col-span-full @max-4xl:py-0">
        <div className="flex flex-wrap items-center justify-end @4xl:mx-auto @4xl:w-24 @4xl:justify-center @4xl:@max-5xl:[&>*:is(a,button)]:size-8 @5xl:w-27">
          <TableAction label={t("overview.plan")} context={r.code} href={projectHref("plan", r.code)}>
            <ListTree aria-hidden />
          </TableAction>
          <TableAction label={t("overview.report")} context={r.code} href={projectHref("status", r.code)}>
            <FileChartColumn aria-hidden />
          </TableAction>
          {r.lifecycle === "CLOSED" ? (
            <StatusBadge label={t("closure.closed")} />
          ) : r.lifecycle === "IN_DELIVERY" && requested ? (
            <StatusBadge label={t("closure.pending")} tone="warning" />
          ) : r.lifecycle === "IN_DELIVERY" && onClose ? (
            <TableAction label={t("closure.close")} context={r.code} onClick={() => onClose(r.code)}>
              <FolderCheck aria-hidden />
            </TableAction>
          ) : null}
        </div>
      </TableCell>
    </TableRow>
  );
}

function HealthBadge({ rag }: { rag: ProjectRow["health"] }) {
  const t = useTranslations("projects.rag");
  return rag ? <StatusBadge label={t(rag)} tone={ragTone[rag]} /> : <StatusBadge label={t("NONE")} className="justify-center whitespace-normal rounded-lg text-center text-balance @4xl:min-w-22 @5xl:rounded-full @5xl:whitespace-nowrap" />;
}

function IndicatorsCard({ data }: { data: ProjectOverviewData }) {
  const t = useTranslations("projects.overview");
  return (
    <Card className="@container @min-[65rem]:col-span-2">
      <div>
        <h2 className="text-card-title font-semibold">{t("indicatorsTitle")}</h2>
        <p className="text-caption text-ink-secondary">{t("indicatorsHint")}</p>
      </div>
      {data.indicators.length === 0 ? (
        <EmptyState description={t("indicatorsEmpty")} />
      ) : (
        <div className="overflow-hidden rounded-t-lg border-b">
          <Table className="@max-2xl:block @max-2xl:[&_tbody]:block">
            <caption className="sr-only">{t("indicatorsTitle")}</caption>
            <TableHeader className="bg-accent @max-2xl:sr-only">
              <TableRow className="border-0 hover:bg-transparent">
                <TableHead className={columnStyle}>{t("colProject")}</TableHead>
                {indicatorKeys.map((k) => (
                  <TableHead key={k} className={cn(columnStyle, "text-center")}>
                    {t(`indicator.${k}`)}
                  </TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.indicators.map((row) => {
                const worst = indicatorKeys.reduce((w, k) => (row.scores[k].score > row.scores[w].score ? k : w), indicatorKeys[0]);
                return (
                  <TableRow key={row.code} className="h-table-row hover:bg-row-hover @max-2xl:grid @max-2xl:h-auto @max-2xl:grid-cols-3 @max-2xl:py-2">
                    <TableCell className="whitespace-normal @max-2xl:col-span-full">
                      <div className="flex flex-col">
                        <span className="font-medium">
                          {row.code} · {row.name}
                        </span>
                        <span className="text-caption text-ink-secondary">{row.scores[worst].reason}</span>
                      </div>
                    </TableCell>
                    {indicatorKeys.map((k) => (
                      <TableCell key={k} className="text-center whitespace-normal">
                        <span className="block text-caption text-ink-secondary @2xl:hidden">{t(`indicator.${k}`)}</span>
                        <span title={row.scores[k].reason}>
                          <StatusBadge label={t(`score.${row.scores[k].score}`)} tone={scoreTone[row.scores[k].score]} className="pointer-events-none" />
                        </span>
                      </TableCell>
                    ))}
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      )}
      {data.indicatorsMore > 0 && <p className="text-caption text-ink-secondary">{t("indicatorsMore", { count: data.indicatorsMore })}</p>}
    </Card>
  );
}

function UpcomingCard({ data }: { data: ProjectOverviewData }) {
  const t = useTranslations("projects");
  const locale = useLocale();
  return (
    <Card>
      <h2 className="text-card-title font-semibold">{t("overview.upcomingTitle")}</h2>
      {data.upcoming.length === 0 ? (
        <EmptyState description={t("overview.upcomingEmpty")} />
      ) : (
        <ul className="flex flex-col divide-y divide-border">
          {[...data.upcoming]
            .sort((a, b) => a.date.localeCompare(b.date))
            .map((m) => (
              <li key={m.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-body">
                <div className="flex min-w-0 flex-1 basis-32 flex-col gap-1">
                  <span className="text-caption text-ink-secondary">{formatDate(m.date, locale)}</span>
                  <span className="wrap-anywhere">
                    <span className="font-medium text-primary">{m.projectCode}</span> {m.name}
                  </span>
                </div>
                <StatusBadge label={t(`milestoneStatus.${m.status}`)} tone={milestoneTone[m.status]} />
              </li>
            ))}
        </ul>
      )}
    </Card>
  );
}

function Card({ className, children }: { className?: string; children: ReactNode }) {
  return <section className={cn("flex min-w-0 flex-col gap-4 rounded-lg border bg-card p-4 xl:p-6", className)}>{children}</section>;
}
