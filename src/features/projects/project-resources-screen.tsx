"use client";

import { Fragment, useState, type ReactNode } from "react";
import { ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { DataTable, type DataTableColumn } from "@/components/shared/data-table/data-table";
import { Pagination } from "@/components/shared/data-table/pagination";
import { PageTabs } from "@/components/page-tabs";
import { StatusBadge } from "@/components/shared/display/status-badge";
import { EmptyState } from "@/components/shared/feedback/empty-state";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { EMPTY_VALUE, formatDate, formatMoney, formatMonthYear, formatNumber, formatPercent } from "@/lib/formatters";
import { cn } from "@/lib/utils";
import type { ProjectSummary } from "./model";
import {
  coverageBand,
  coveragePage,
  coverageScales,
  detailRows,
  detailValue,
  filterRoles,
  hasGap,
  reportingPeriods,
  type Booking,
  type CoverageBand,
  type CoverageScale,
  type EffortRow,
  type ProjectResources as ProjectResourcesData,
  type ReportingPeriod,
  type RoleFilter,
  type TeamMember,
} from "./resource-model";
import type { BookingRequestInput } from "./booking-request";
import { BookingRequestDialog } from "./components/booking-request-dialog";
import { ProjectMetric, ProjectMetrics } from "./components/project-metrics";
import { ProjectHeader } from "./components/project-header";
import { Section } from "@/components/shared/display/section";
import { noOrphan } from "@/lib/no-orphan";

const PAGE_SIZE = 10;
const resourceTable = cn(
  "tabular-nums [&_tr>*]:px-3 [&_th]:whitespace-normal [&_td]:py-2.5",
  "[&_tr>*:first-child]:sticky [&_tr>*:first-child]:left-0 [&_tr>*:first-child]:z-10",
  "[&_tr>*:first-child]:w-40 [&_tr>*:first-child]:min-w-32 [&_tr>*:first-child]:wrap-anywhere",
  "[&_th:first-child]:bg-card [&_td:first-child]:bg-card [&_tr:hover>td:first-child]:bg-row-hover",
  "@max-lg:[&_tr>*:first-child]:w-28 @max-lg:[&_tr>*:first-child]:min-w-28",
  "@max-[64rem]:[&_tr>*:first-child]:shadow-[1px_0_var(--border)]",
);
const BAND_CLASS: Record<CoverageBand, string> = {
  NO_DEMAND: "bg-muted text-muted-foreground",
  COVERED: "bg-success-subtle text-success",
  UP_TO_25: "bg-warning-subtle text-warning",
  UP_TO_60: "bg-warning/30 text-warning",
  OVER_60: "bg-warning/60 text-foreground",
};

interface ProjectResourcesProps {
  projects: ProjectSummary[];
  selected: ProjectSummary;
  onSelect: (code: string) => void;
  period: ReportingPeriod;
  onPeriodChange: (period: ReportingPeriod) => void;
  // months or weeks in the coverage matrix
  onScaleChange: (scale: CoverageScale) => void;
  data: ProjectResourcesData;
  // shown only with projects.booking; returns false when nothing was saved
  onRequest?: (input: BookingRequestInput) => boolean;
}

export function ProjectResources({ projects, selected, onSelect, period, onPeriodChange, onScaleChange, data, onRequest }: ProjectResourcesProps) {
  const t = useTranslations("projects.resources");
  const locale = useLocale();
  const days = (v: number) => t("days", { value: formatNumber(v, locale) });
  const pending = data.bookings.filter((b) => b.status === "PENDING").length;
  const [requesting, setRequesting] = useState(false);
  const [tab, setTab] = useState("coverage");

  function changeTab(next: string) {
    setTab(next);
    document.getElementById("main-content")?.scrollTo({ top: 0 });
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
          facts={[
            { label: t("factSource"), value: t(`source.${data.planSource}`) },
          ]}
          actions={
            <>
              <Select value={period} onValueChange={(v) => onPeriodChange(v as ReportingPeriod)}>
                <SelectTrigger className="w-44 bg-card data-[size=default]:h-control @max-lg:w-full" aria-label={t("periodLabel")}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {reportingPeriods.map((p) => (
                    <SelectItem key={p} value={p}>
                      {t(`period.${p}`)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {onRequest && (
                <Button className="h-control @max-lg:w-full" onClick={() => setRequesting(true)}>
                  <Plus aria-hidden />
                  {t("request.open")}
                </Button>
              )}
            </>
          }
        />
      }
      label={t("title")}
      tabs={[
        { value: "coverage", label: t("tabCoverage") },
        { value: "effort", label: t("tabEffort") },
        { value: "team", label: t("tabTeam") },
        { value: "bookings", label: t("tabBookings"), waiting: pending },
      ]}
      value={tab}
      onChange={changeTab}
    >
      <div className="@container flex min-w-0 flex-col gap-4 lg:gap-5">
        {onRequest && requesting && (
          <BookingRequestDialog
            code={selected.code}
            candidates={data.candidates}
            estimateRoles={data.estimateRoles}
            bookings={data.bookings}
            onRequest={onRequest}
            onClose={() => setRequesting(false)}
          />
        )}
        {tab === "coverage" && (
          <>
            <ProjectMetrics>
          <ProjectMetric
            label={t("kpiCoverage")}
            value={data.kpis.coverage === null ? EMPTY_VALUE : formatPercent(data.kpis.coverage, "ratio", locale, 0)}
          />
          <ProjectMetric
            label={t("kpiDemand")}
            value={days(data.kpis.demand)}
          />
          <ProjectMetric label={t("kpiCapacity")} value={days(data.kpis.capacity)} />
          <ProjectMetric label={t("kpiShortfall")} value={days(data.kpis.shortfall)} />
        </ProjectMetrics>
            <CoverageTab key={selected.code} data={data} onScaleChange={onScaleChange} />
          </>
        )}
        {tab === "effort" && <EffortTab data={data} />}
        {tab === "team" && <TeamTab key={selected.code} team={data.team} />}
        {tab === "bookings" && <BookingsTab key={selected.code} data={data} />}
      </div>
    </PageTabs>
  );
}

type CoverageView = "HEATMAP" | "DETAIL";

function CoverageTab({ data, onScaleChange }: { data: ProjectResourcesData; onScaleChange: (scale: CoverageScale) => void }) {
  const t = useTranslations("projects.resources");
  const locale = useLocale();
  const [filter, setFilter] = useState<RoleFilter>("ALL");
  const [view, setView] = useState<CoverageView>("HEATMAP");
  const [page, setPage] = useState(0);
  const num = (v: number) => formatNumber(v, locale, 1);
  const days = (v: number) => t("days", { value: formatNumber(v, locale) });
  const roles = filterRoles(data.roles, filter);
  const gapRoles = [...data.roles].filter((r) => hasGap(r.totalShortfall)).sort((a, b) => b.totalShortfall - a.totalShortfall);
  const maxGap = Math.max(1, ...gapRoles.map((r) => r.totalShortfall));
  const maxProfile = Math.max(1, ...data.profile.flatMap((p) => [p.demand, p.capacity, p.estimate]));
  const unassigned = data.roles.find((role) => role.kind === "UNASSIGNED");
  const roleLabel = (r: (typeof data.roles)[number]) => (r.kind === "UNASSIGNED" ? t("unassigned") : r.role);
  const roleSub = (r: (typeof data.roles)[number]) => (r.kind === "OUTSIDE_BC" ? t("attentionOutside") : r.kind === "UNASSIGNED" ? null : r.seniority);
  const { scale, periods } = data;
  const shown = coveragePage(periods.length, scale, page);
  const columns = periods.map((p, i) => ({ ...p, i })).slice(shown.from, shown.to);
  const label = (p: { start: string; end: string }) =>
    scale === "WEEK" ? `${formatDate(p.start, locale).slice(0, 5)} – ${formatDate(p.end, locale).slice(0, 5)}` : formatMonthYear(p.start, locale);
  // the matrix totals cover every period of the scale, not only the columns shown
  const matrixShortfall = data.rolesTotal.reduce((s, c) => s + c.shortfall, 0);

  function changeScale(next: CoverageScale) {
    setPage(0);
    onScaleChange(next);
  }

  return (
    <div className="flex min-w-0 flex-col gap-4 lg:gap-5">
      <div className="grid gap-4 @min-[56rem]:grid-cols-3 lg:gap-5">
        <Section title={t("profileTitle")} className="@min-[56rem]:col-span-2">
          <div role="region" aria-label={t("profileTitle")} tabIndex={0} className="overflow-x-auto rounded-sm focus-visible:ring-2 focus-visible:ring-ring">
            <ul className="flex h-48 items-end gap-2 pt-1">
              {data.profile.map((p, i) => {
                const date = formatMonthYear(data.months[i], locale);
                const [month, year] = date.split("/");
                const description = `${date}: ${t("seriesDemand")} ${num(p.demand)}, ${t("seriesCapacity")} ${num(p.capacity)}, ${t("seriesEstimate")} ${num(p.estimate)}`;
                return (
                  <li
                    key={data.months[i]}
                    aria-label={description}
                    title={description}
                    className="flex h-full min-w-8 flex-1 flex-col items-center rounded-sm hover:bg-accent"
                  >
                    <div className="flex w-full max-w-11 flex-1 items-end gap-px">
                      <span className="flex-1 rounded-t-sm bg-primary" style={{ height: `${(p.demand / maxProfile) * 100}%` }} />
                      <span className="flex-1 rounded-t-sm bg-success" style={{ height: `${(p.capacity / maxProfile) * 100}%` }} />
                      <span className="flex-1 rounded-t-sm bg-primary/30" style={{ height: `${(p.estimate / maxProfile) * 100}%` }} />
                    </div>
                    <span className="w-full border-t pt-1 text-center text-caption tabular-nums">
                      {month}
                      <span className="block text-ink-secondary">{year}</span>
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>
          <ul className="flex flex-wrap justify-center gap-x-4 gap-y-1 text-caption text-ink-secondary">
            <Legend className="bg-primary">{t("seriesDemand")}</Legend>
            <Legend className="bg-success">{t("seriesCapacity")}</Legend>
            <Legend className="bg-primary/30">{t("seriesEstimate")}</Legend>
          </ul>
        </Section>
        <Section title={t("gapTitle")}>
          {gapRoles.length === 0 ? (
            <p className="text-body text-ink-secondary">{t("noGap")}</p>
          ) : (
            <ul className="flex flex-1 flex-col justify-evenly gap-3">
              {gapRoles.map((r) => (
                <li key={r.id} className="flex flex-col gap-1 text-body">
                  <span className="flex justify-between gap-2">
                    <span className="wrap-anywhere">{roleLabel(r)}</span>
                    <span className="shrink-0 font-medium tabular-nums text-warning">{days(r.totalShortfall)}</span>
                  </span>
                  <div className="h-1.5 overflow-hidden rounded-full bg-muted" aria-hidden>
                    <div className="h-full bg-warning" style={{ width: `${(r.totalShortfall / maxGap) * 100}%` }} />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Section>
      </div>

      <Section title={t("matrixTitle")}>
        <div className="flex flex-wrap items-center gap-3">
          <Select value={filter} onValueChange={(v) => setFilter(v as RoleFilter)}>
            <SelectTrigger className="w-52 bg-card data-[size=default]:h-control @max-lg:w-full" aria-label={t("roleFilterLabel")}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {(["ALL", "GAPS", "OUTSIDE_BC"] as const).map((f) => (
                <SelectItem key={f} value={f}>
                  {t(`roleFilter.${f}`)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Toggle label={t("scaleLabel")} value={scale} options={coverageScales.map((s) => ({ value: s, label: t(`scale.${s}`) }))} onChange={changeScale} />
          <Toggle label={t("viewLabel")} value={view} options={(["HEATMAP", "DETAIL"] as const).map((v) => ({ value: v, label: t(`view.${v}`) }))} onChange={setView} />
        </div>
        <ul className="flex flex-wrap gap-3 text-caption text-ink-secondary">
          {(Object.keys(BAND_CLASS) as CoverageBand[]).map((b) => (
            <Legend key={b} className={BAND_CLASS[b]}>
              {t(`band.${b}`)}
            </Legend>
          ))}
        </ul>
        {shown.pages > 1 && (
          <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-ink-secondary">
            <p>
              {periods.length > 0 && t(`showing.${scale}`, { from: label(periods[shown.from]), to: label(periods[shown.to - 1]), count: periods.length })}
            </p>
            {(
              <div className="flex gap-1">
                <Button size="sm" variant="outline" aria-label={t("prevPage")} disabled={shown.page === 0} onClick={() => setPage(shown.page - 1)}>
                  <ChevronLeft aria-hidden />
                </Button>
                <Button size="sm" variant="outline" aria-label={t("nextPage")} disabled={shown.page >= shown.pages - 1} onClick={() => setPage(shown.page + 1)}>
                  <ChevronRight aria-hidden />
                </Button>
              </div>
            )}
          </div>
        )}
        {roles.length === 0 ? (
          <EmptyState variant="no-results" title={t("rolesEmpty")} />
        ) : (
          <div className="overflow-hidden rounded-lg border">
            <Table className="[&_tr>*:first-child]:shadow-[1px_0_var(--border)] [&_tr>*:first-child]:w-48 [&_tr>*:first-child]:max-w-48 [&_tr>*:first-child]:wrap-anywhere @lg:[&_tr>*:first-child]:w-60 @lg:[&_tr>*:first-child]:max-w-60">
              <caption className="sr-only">{t("matrixTitle")}</caption>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className="sticky left-0 z-10 min-w-48 bg-card px-3 whitespace-normal text-caption font-medium text-ink-secondary">{t("colRole")}</TableHead>
                  {columns.map((p) => (
                    <TableHead key={p.start} className="px-1 text-center text-caption font-medium whitespace-nowrap text-ink-secondary">
                      <span className={p.elapsed ? "font-normal" : "text-foreground"}>{label(p)}</span>
                    </TableHead>
                  ))}
                  <TableHead className="px-4 text-right text-caption font-medium text-ink-secondary">{t("colTotal")}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                <TableRow className="bg-muted/50 hover:bg-muted/50">
                  <TableCell className="sticky left-0 z-10 bg-muted px-3 font-semibold whitespace-normal">{t("totalShortfall")}</TableCell>
                  {columns.map((p) => (
                    <TableCell key={p.start} className="px-1 text-center font-semibold tabular-nums">
                      {hasGap(data.rolesTotal[p.i].shortfall) ? num(data.rolesTotal[p.i].shortfall) : ""}
                    </TableCell>
                  ))}
                  <TableCell className="px-4 text-right font-semibold tabular-nums">{num(matrixShortfall)}</TableCell>
                </TableRow>
                {roles.map((r) => (
                  <Fragment key={r.id}>
                    <TableRow className="hover:bg-row-hover">
                      <TableCell className="sticky left-0 z-10 bg-card px-3 whitespace-normal">
                        <span className="font-medium">{noOrphan([roleLabel(r), roleSub(r)].filter(Boolean).join(" · "))}</span>
                      </TableCell>
                      {columns.map((p) => {
                        const c = r.cells[p.i];
                        return (
                          <TableCell key={p.start} className="p-0.5">
                            <span
                              className={cn("flex h-9 min-w-12 items-center justify-center rounded-sm text-caption font-medium tabular-nums", BAND_CLASS[coverageBand(c)])}
                              title={t("cellTitle", { period: label(p), demand: num(c.demand), capacity: num(c.capacity), shortfall: num(c.shortfall) })}
                            >
                              {hasGap(c.shortfall) ? num(c.shortfall) : ""}
                            </span>
                          </TableCell>
                        );
                      })}
                      <TableCell className={cn("px-4 text-right font-medium tabular-nums", hasGap(r.totalShortfall) && "text-warning")}>{num(r.totalShortfall)}</TableCell>
                    </TableRow>
                    {view === "DETAIL" &&
                      detailRows.map((row) => (
                        <TableRow key={row} className="text-caption text-ink-secondary hover:bg-transparent">
                          <TableCell className="sticky left-0 z-10 bg-card py-1 pr-2 pl-5 whitespace-normal">{t(`detail.${row}`)}</TableCell>
                          {columns.map((p) => (
                            <TableCell key={p.start} className="px-1 py-1 text-center tabular-nums">
                              {num(detailValue(r.cells[p.i], row))}
                            </TableCell>
                          ))}
                          <TableCell className="px-4 py-1 text-right tabular-nums">{num(r.cells.reduce((s, c) => s + detailValue(c, row), 0))}</TableCell>
                        </TableRow>
                      ))}
                  </Fragment>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </Section>

      <div>
        <Section title={t("attentionTitle")}>
          {data.attention.length === 0 ? (
            <p className="text-body text-ink-secondary">{t("attentionEmpty")}</p>
          ) : (
            <ul className="flex flex-col gap-2 text-body">
              {data.attention.map((a) => (
                <li key={a.role} className="flex flex-wrap justify-between gap-2">
                  <span className="font-medium">{a.role === unassigned?.role ? t("unassigned") : a.role}</span>
                  <span className="text-warning">
                    {t("attentionLine", { value: num(a.uncovered) })}
                    {a.outsideBc && ` · ${t("attentionOutside")}`}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Section>
      </div>
    </div>
  );
}

function Toggle<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: { value: T; label: string }[]; onChange: (value: T) => void }) {
  return (
    <div role="group" aria-label={label} className="inline-flex flex-wrap gap-1 rounded-lg bg-muted p-1 @max-lg:w-full">
      {options.map((o) => (
        <Button key={o.value} size="sm" variant="ghost" className="min-h-8 flex-1 aria-pressed:bg-card aria-pressed:text-primary aria-pressed:shadow-sm" aria-pressed={o.value === value} onClick={() => onChange(o.value)}>
          {o.label}
        </Button>
      ))}
    </div>
  );
}

function EffortTab({ data }: { data: ProjectResourcesData }) {
  const t = useTranslations("projects.resources");
  const locale = useLocale();
  const num = (v: number) => formatNumber(v, locale, 1);
  const money = (v: number) => formatMoney(v, "EUR", locale);
  const signed = (v: number, fmt: (n: number) => string, threshold: number) => (
    <span className={v > threshold ? "text-warning" : undefined}>{`${v > 0 ? "+" : ""}${fmt(v)}`}</span>
  );
  const unassigned = data.roles.find((role) => role.kind === "UNASSIGNED");
  const columns: DataTableColumn<EffortRow>[] = [
    {
      id: "role",
      header: t("colRole"),
      cell: (r) => <span className="font-medium">{r.role === unassigned?.role ? t("unassigned") : r.role}</span>,
    },
    { id: "seniority", header: t("colSeniority"), cell: (r) => r.seniority || EMPTY_VALUE },
    { id: "bcEffort", header: t("colBcEffort"), cell: (r) => num(r.businessCaseEffort), align: "right" },
    { id: "currentEffort", header: t("colCurrentEffort"), cell: (r) => num(r.currentEffort), align: "right" },
    { id: "effortVariance", header: t("colEffortVariance"), cell: (r) => signed(r.effortVariance, num, 0.05), align: "right" },
    { id: "dayRate", header: t("colDayRate"), cell: (r) => money(r.dayRate), align: "right" },
    { id: "bcCost", header: t("colBcCost"), cell: (r) => money(r.businessCaseCost), align: "right" },
    { id: "currentCost", header: t("colCurrentCost"), cell: (r) => money(r.currentCost), align: "right" },
    { id: "costVariance", header: t("colCostVariance"), cell: (r) => signed(r.costVariance, money, 0.5), align: "right" },
  ];
  const total = data.effortTotal;

  return (
    <Section title={t("effortTitle")}>
      <DataTable
        className={cn(resourceTable, "[&_table]:min-w-[60rem]")}
        caption={t("effortTitle")}
        columns={columns}
        rows={data.effort}
        getRowId={(r) => r.id}
        empty={<EmptyState />}
        footer={{
          role: t("total"),
          bcEffort: num(total.businessCaseEffort),
          currentEffort: num(total.currentEffort),
          bcCost: money(total.businessCaseCost),
          currentCost: money(total.currentCost),
          costVariance: signed(total.costVariance, money, 0.5),
        }}
      />
    </Section>
  );
}

function TeamTab({ team }: { team: TeamMember[] }) {
  const t = useTranslations("projects.resources");
  const locale = useLocale();
  const [page, setPage] = useState(1);
  const sorted = [...team].sort((a, b) => a.person.localeCompare(b.person));
  const columns: DataTableColumn<TeamMember>[] = [
    { id: "person", header: t("colPerson"), cell: (r) => <span className="font-medium">{r.person}</span> },
    { id: "role", header: t("colRole"), cell: (r) => r.role ?? EMPTY_VALUE },
    { id: "type", header: t("colType"), cell: (r) => t(r.external ? "external" : "internal") },
    { id: "dayRate", header: t("colDayRate"), cell: (r) => formatMoney(r.dayRate, "EUR", locale), align: "right" },
    { id: "tasks", header: t("colTasks"), cell: (r) => t("tasksValue", { total: r.tasks, open: r.openTasks }) },
    { id: "days", header: t("colAssignedDays"), cell: (r) => formatNumber(r.assignedDays, locale), align: "right" },
    {
      id: "load",
      header: t("colLoad"),
      cell: (r) => (
        <div className="flex min-w-28 items-center gap-2">
          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted" aria-hidden>
            <div className={cn("h-full", r.load > 1 ? "bg-danger" : "bg-primary")} style={{ width: `${Math.min(1, r.load) * 100}%` }} />
          </div>
          <span className={cn("shrink-0 text-caption tabular-nums whitespace-nowrap", r.load > 1 && "text-danger")}>{formatPercent(r.load, "ratio", locale, 0)}</span>
        </div>
      ),
    },
    { id: "booked", header: t("colBookedHere"), cell: (r) => (r.bookedHere === null ? t("notBooked") : formatPercent(r.bookedHere, "percent", locale, 0)) },
  ];
  return (
    <div className="@container min-w-0">
      <DataTable
        className={cn(resourceTable, "[&_table]:min-w-[56rem]")}
        caption={t("teamTitle")}
        columns={columns}
        rows={sorted.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)}
        getRowId={(r) => r.id}
        empty={<EmptyState title={t("teamEmpty")} />}
      />
      {sorted.length > PAGE_SIZE && <Pagination page={page} pageSize={PAGE_SIZE} total={sorted.length} onPageChange={setPage} />}
    </div>
  );
}

function BookingsTab({ data }: { data: ProjectResourcesData }) {
  const t = useTranslations("projects.resources");
  const locale = useLocale();
  const [page, setPage] = useState(1);
  const sorted = [...data.bookings].sort((a, b) => a.person.localeCompare(b.person));
  const columns: DataTableColumn<Booking>[] = [
    { id: "person", header: t("colPerson"), cell: (r) => <span className="font-medium">{r.person}</span> },
    { id: "role", header: t("colRole"), cell: (r) => r.role ?? EMPTY_VALUE },
    { id: "type", header: t("colType"), cell: (r) => t(r.external ? "external" : "internal") },
    { id: "allocation", header: t("colAllocation"), cell: (r) => `${formatPercent(r.allocation, "percent", locale, 0)}${r.adjustedByRm ? "*" : ""}`, align: "right" },
    { id: "from", header: t("colFrom"), cell: (r) => formatDate(r.from, locale) },
    {
      id: "until",
      header: t("colUntil"),
      cell: (r) =>
        r.until ? (
          <span className={r.endsBeforeProject ? "font-semibold text-warning" : undefined}>
            {formatDate(r.until, locale)}
            {r.endsBeforeProject && <span className="sr-only">{t("endsBeforeProject")}</span>}
          </span>
        ) : (
          t("notSet")
        ),
    },
    { id: "projectEnd", header: t("colProjectEnds"), cell: () => formatDate(data.projectEnd, locale) },
    {
      id: "status",
      header: t("colStatus"),
      cell: (r) => (
          <StatusBadge label={t(`bookingStatus.${r.status}`)} tone={r.status === "CONFIRMED" ? "success" : r.status === "DECLINED" ? "danger" : "warning"} />
      ),
    },
    { id: "note", header: t("colNote"), className: "min-w-40 whitespace-normal", cell: (r) => r.note || EMPTY_VALUE },
  ];
  return (
    <div className="@container min-w-0">
      <DataTable
        className={cn(resourceTable, "[&_table]:min-w-[56rem]")}
        caption={t("bookingsTitle")}
        columns={columns}
        rows={sorted.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)}
        getRowId={(r) => r.id}
        empty={<EmptyState title={t("bookingsEmpty")} />}
      />
      {sorted.length > PAGE_SIZE && <Pagination page={page} pageSize={PAGE_SIZE} total={sorted.length} onPageChange={setPage} />}
    </div>
  );
}

function Legend({ className, children }: { className: string; children: ReactNode }) {
  return (
    <li className="inline-flex items-center gap-1.5">
      <span className={cn("size-2.5 rounded-sm", className)} aria-hidden />
      {children}
    </li>
  );
}
