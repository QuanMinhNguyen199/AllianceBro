"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { CalendarDays, ChevronRight, ClipboardList, TriangleAlert, Upload } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { DataTable, type DataTableColumn } from "@/components/shared/data-table/data-table";
import { DashboardTable, dashboardTableStyle } from "@/components/shared/data-table/dashboard-table";
import { Pagination } from "@/components/shared/data-table/pagination";
import { PageTabs } from "@/components/page-tabs";
import { ProjectMetric, ProjectMetrics } from "@/features/projects/components/project-metrics";
import { StatusBadge, type StatusTone } from "@/components/shared/display/status-badge";
import { EmptyState } from "@/components/shared/feedback/empty-state";
import { InboxFilters } from "@/components/shared/filters/filter-bar";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { EMPTY_VALUE, formatDate, formatNumber, formatPercent } from "@/lib/formatters";
import { cn } from "@/lib/utils";
import {
  filterPeople,
  loadBand,
  type AttentionKind,
  type ExceptionKind,
  type LoadBand,
  type PersonBooking,
  type PersonLoad,
  type ResourceDashboard as ResourceDashboardData,
  type RoleAction,
  type RoleCapacity,
  type SourceFilter,
} from "./model";
import type { ImportRecord, ImportReport } from "./people-import";
import { PeopleImportDialog } from "./components/people-import-dialog";
import { Section } from "@/components/shared/display/section";
import { noOrphan } from "@/lib/no-orphan";

const PAGE_SIZE = 10;
const BAND_CLASS: Record<LoadBand, string> = {
  NONE: "bg-muted text-muted-foreground",
  OK: "bg-success-subtle text-success",
  HIGH: "bg-warning-subtle text-warning",
  OVER: "bg-danger-subtle text-danger",
  NO_CAPACITY: "bg-muted text-muted-foreground",
};
const ATTENTION_TONE: Record<AttentionKind, StatusTone> = {
  OVERALLOCATED: "danger",
  ROLE_SHORTAGE: "danger",
  RELEASE_REVIEW: "warning",
  NO_CAPACITY: "warning",
  DECISION_DUE: "warning",
  ROLLING_OFF: "info",
};
const EXCEPTION_TONE: Record<ExceptionKind, StatusTone> = { OVERALLOCATION: "danger", NO_CAPACITY: "warning", RELEASE_REVIEW: "warning" };
const ROLE_TONE: Record<RoleAction, StatusTone> = { SOURCE_EXTERNALLY: "danger", SHORT: "warning", SPARE: "info", BALANCED: "success" };

interface ResourceDashboardProps {
  data: ResourceDashboardData;
  onWeekChange: (week: string) => void;
  // shown only with resources.decide; returns false when nothing was saved
  onRelease?: (person: string, projectCode: string) => boolean;
  // people and roles import, shown only with resources.import; returns false when nothing was saved
  imports?: ImportRecord[];
  onImport?: (file: { name: string; size: number }, report: ImportReport) => boolean;
}

export function ResourceDashboard({ data, onWeekChange, onRelease, imports, onImport }: ResourceDashboardProps) {
  const t = useTranslations("resources");
  const [tab, setTab] = useState("overview");
  const [importing, setImporting] = useState(false);
  const locale = useLocale();
  const fte = (v: number) => t("dashboard.fte", { value: formatNumber(v, locale, 1) });
  const { kpis } = data;

  const title = t("dashboard.title", { date: formatDate(data.weekStart, locale) });
  return (
    <PageTabs
      header={
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Select value={data.weekStart} onValueChange={onWeekChange}>
            <SelectTrigger className="w-full bg-card data-[size=default]:h-control @lg:w-56 [&_[data-slot=select-value]]:flex-1" aria-label={t("dashboard.weekLabel")}>
              <CalendarDays aria-hidden className="size-4 text-primary" />
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {data.weekOptions.map((w) => (
                <SelectItem key={w} value={w}>
                  {t("week", { date: formatDate(w, locale) })}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <div className="flex flex-wrap items-center gap-2 @max-lg:w-full">
            {onImport && (
              <Button className="h-control @max-lg:flex-1" variant="outline" onClick={() => setImporting(true)}>
                <Upload aria-hidden />
                {t("import.open")}
              </Button>
            )}
            <Button asChild className="h-control px-4 @max-lg:flex-1">
              <Link href="/resources/bookings">
                <ClipboardList aria-hidden />
                {t("dashboard.bookingRequests")}
              </Link>
            </Button>
          </div>
        </div>
      }
      label={title}
      value={tab}
      onChange={(value) => {
        setTab(value);
        document.getElementById("main-content")?.scrollTo({ top: 0 });
      }}
      tabs={[
        { value: "overview", label: t("dashboard.tabOverview") },
        { value: "heatmap", label: t("dashboard.tabHeatmap") },
        { value: "roles", label: t("dashboard.tabRoles") },
        { value: "rolling", label: t("dashboard.tabRolling") },
        { value: "exceptions", label: t("dashboard.tabExceptions"), waiting: data.exceptions.length },
      ]}
    >
      <h1 className="sr-only">{title}</h1>
      <div className="@container flex min-w-0 flex-col gap-4 lg:gap-5">
        {onImport && importing && <PeopleImportDialog imports={imports ?? []} onImport={onImport} onClose={() => setImporting(false)} />}

        {tab === "overview" && (
          <ProjectMetrics>
          <ProjectMetric
            label={t("dashboard.kpiCapacity")}
            value={fte(kpis.capacityFte)}
          />
          <ProjectMetric
            label={t("dashboard.kpiBooked")}
            value={kpis.bookedFte === null ? EMPTY_VALUE : fte(kpis.bookedFte)}
          />
          <ProjectMetric
            label={t("dashboard.kpiGap")}
            value={kpis.gapFte < 0.05 ? t("dashboard.kpiGapNone") : `-${fte(kpis.gapFte)}`}
          />
          <ProjectMetric
            label={t("dashboard.kpiOver")}
            value={formatNumber(kpis.overAllocated, locale)}
          />
        </ProjectMetrics>
        )}

        {tab === "heatmap" && data.stoppedProjects.codes.length > 0 && (
          <div role="status" className="flex items-start gap-2 rounded-lg border border-warning-border bg-warning-subtle px-4 py-3 text-body text-warning">
            <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
            {t("dashboard.stoppedBanner", { people: data.stoppedProjects.people, codes: data.stoppedProjects.codes.join(", ") })}
          </div>
        )}

        {tab === "overview" && <OverviewTab data={data} />}
        {tab === "heatmap" && <HeatmapTab data={data} onRelease={onRelease} />}
        {tab === "roles" && <RolesTab roles={data.roles} />}
        {tab === "rolling" && <RollingTab data={data} />}
        {tab === "exceptions" && <ExceptionsTab data={data} />}
      </div>
    </PageTabs>
  );
}

function OverviewTab({ data }: { data: ResourceDashboardData }) {
  const t = useTranslations("resources.dashboard");
  const locale = useLocale();
  const num = (v: number) => formatNumber(v, locale, 1);
  const { chart } = data;
  const max = 1.18 * Math.max(chart.capacityFte, ...chart.confirmed.map((c) => c + chart.pendingFte + chart.unbookedFte), 0.1);
  const capY = (chart.capacityFte / max) * 100;

  return (
    <div className="grid gap-4 @min-[62rem]:grid-cols-[minmax(0,1.9fr)_minmax(0,1fr)]">
      <Section title={t("chartTitle")}>
        <div className="overflow-x-auto">
          <div className="min-w-[36rem]">
            <div className="relative flex h-52 items-end @min-[62rem]:h-64 gap-2 border-b bg-[linear-gradient(to_top,var(--border)_1px,transparent_1px)] bg-size-[100%_25%]" role="list">
              <span className="absolute inset-x-0 z-10 border-t-2 border-dashed border-foreground/65" style={{ bottom: `${capY}%` }} aria-hidden />
              {chart.confirmed.map((confirmed, i) => {
                const total = confirmed + chart.pendingFte + chart.unbookedFte;
                const label = t("chartWeek", {
                  date: formatDate(data.weeks[i], locale), confirmed: num(confirmed),
                  pending: num(chart.pendingFte), unbooked: num(chart.unbookedFte), total: num(total),
                });
                return (
                  <div
                    key={data.weeks[i]}
                    role="listitem"
                    title={label}
                    aria-label={label}
                    className="relative mx-auto flex max-w-12 min-w-0 flex-1 flex-col-reverse rounded-t-sm"
                    style={{ height: `${(total / max) * 100}%` }}
                  >
                    <span aria-hidden className={cn("absolute bottom-full left-1/2 z-20 mb-0.5 w-max -translate-x-1/2 rounded-sm bg-card px-1 whitespace-nowrap text-center text-caption font-semibold tabular-nums", total > chart.capacityFte && "text-danger")}>
                      {num(total)}
                    </span>
                    <span className="bg-primary" style={{ flexGrow: confirmed }} />
                    <span className="bg-info-border" style={{ flexGrow: chart.pendingFte }} />
                    <span className="rounded-t-sm bg-chart-5" style={{ flexGrow: chart.unbookedFte }} />
                  </div>
                );
              })}
            </div>
            <div className="mt-2 flex gap-2 text-center text-caption tabular-nums text-ink-secondary">
              {data.weeks.map((w) => (
                <time key={w} dateTime={w} className="mx-auto max-w-12 min-w-0 flex-1">{formatDate(w, locale).slice(0, 5)}</time>
              ))}
            </div>
          </div>
        </div>
        <ul className="flex flex-wrap gap-x-4 gap-y-2 text-caption text-ink-secondary">
          <Legend className="bg-primary">{t("seriesConfirmed")}</Legend>
          <Legend className="bg-info-border">{t("seriesPending")}</Legend>
          <Legend className="bg-chart-5">{t("seriesUnbooked")}</Legend>
          <li className="inline-flex items-center gap-1.5"><span className="w-4 border-t-2 border-dashed border-foreground/65" aria-hidden />{t("kpiCapacity")}</li>
        </ul>
      </Section>
      <Section title={t("attentionTitle")}>
        {data.attention.length === 0 ? (
          <p className="text-body text-ink-secondary">{t("attentionEmpty")}</p>
        ) : (
          <ul className="grid gap-x-5 divide-y @2xl:grid-cols-2 @min-[62rem]:grid-cols-1">
            {data.attention.map((a) => (
              <li key={a.kind} className="grid gap-1 py-2.5 text-sm first:pt-0 last:pb-0">
                <StatusBadge label={t(`attention.${a.kind}`)} tone={ATTENTION_TONE[a.kind]} />
                <span className="pl-4">{noOrphan(a.text)}</span>
              </li>
            ))}
          </ul>
        )}
      </Section>
    </div>
  );
}

function HeatmapTab({ data, onRelease }: { data: ResourceDashboardData; onRelease?: ResourceDashboardProps["onRelease"] }) {
  const t = useTranslations("resources");
  const locale = useLocale();
  const [search, setSearch] = useState("");
  const [role, setRole] = useState("ALL");
  const [source, setSource] = useState<SourceFilter>("ALL");
  const [page, setPage] = useState(1);
  const roles = [...new Set(data.people.map((p) => p.role))].sort((a, b) => a.localeCompare(b));
  const people = filterPeople(data.people, search, role, source);
  const rows = people.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const reset = <T,>(set: (v: T) => void) => (v: T) => {
    set(v);
    setPage(1);
  };

  return (
    <div className="flex flex-col gap-4">
      <InboxFilters search={search} onSearchChange={reset(setSearch)} searchPlaceholder={t("dashboard.search")}>
        <Select value={role} onValueChange={reset(setRole)}>
          <SelectTrigger className="w-full bg-card data-[size=default]:h-control sm:w-48" aria-label={t("dashboard.roleLabel")}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">{t("dashboard.allRoles")}</SelectItem>
            {roles.map((r) => (
              <SelectItem key={r} value={r}>
                {r}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={source} onValueChange={(v) => reset(setSource)(v as SourceFilter)}>
          <SelectTrigger className="w-full bg-card data-[size=default]:h-control sm:w-36" aria-label={t("dashboard.sourceLabel")}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {(["ALL", "INTERNAL", "EXTERNAL"] as const).map((s) => (
              <SelectItem key={s} value={s}>
                {t(`dashboard.source.${s}`)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </InboxFilters>
      <section className="flex min-w-0 flex-col gap-3">
        <div>
          <ul className="flex flex-wrap gap-3 text-caption text-ink-secondary">
            {(["OK", "HIGH", "OVER", "NONE", "NO_CAPACITY"] as const).map((b) => (
              <Legend key={b} className={cn(BAND_CLASS[b], b === "NO_CAPACITY" && "border border-dashed border-muted-foreground")}>
                {t(`dashboard.band.${b}`)}
              </Legend>
            ))}
          </ul>
        </div>

        {people.length === 0 ? (
          <EmptyState variant="no-results" title={t("dashboard.peopleEmpty")} />
        ) : (
          <div className="min-w-0 overflow-hidden border-b">
            <Table>
              <caption className="sr-only">{t("dashboard.heatmapTitle")}</caption>
              <TableHeader>
                <TableRow className="border-0 hover:bg-transparent">
                  <TableHead className="sticky left-0 z-10 w-48 min-w-32 bg-card px-3">{t("dashboard.colPerson")}</TableHead>
                  <TableHead className="px-3">{t("dashboard.colRole")}</TableHead>
                  <TableHead className="px-3">{t("dashboard.sourceLabel")}</TableHead>
                  <TableHead className="px-3 text-right">{t("dashboard.colPending")}</TableHead>
                  {data.weeks.map((w) => (
                    <TableHead key={w} className="px-1 text-center text-caption whitespace-nowrap">
                      {formatDate(w, locale).slice(0, 5)}
                    </TableHead>
                  ))}
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((p) => (
                  <PersonRow key={p.id} person={p} bookings={data.bookings.filter((b) => b.personId === p.id)} onRelease={onRelease} />
                ))}
              </TableBody>
            </Table>
          </div>
        )}
        {people.length > 0 && (
          <>
            <Pagination className="py-0" page={page} pageSize={PAGE_SIZE} total={people.length} onPageChange={setPage} />
          </>
        )}
      </section>
    </div>
  );
}

function PersonRow({ person: p, bookings, onRelease }: PersonPanelProps) {
  const t = useTranslations("resources");
  const locale = useLocale();
  const pct = (v: number) => formatPercent(v, "percent", locale, 0);
  return (
    <TableRow className="hover:bg-row-hover">
      <TableCell className="sticky left-0 z-10 bg-card px-2 py-2 whitespace-normal wrap-anywhere">
        <Dialog>
          <DialogTrigger asChild>
            <button
              type="button"
              className="flex w-full cursor-pointer items-center justify-between gap-1 rounded-md p-1 text-left text-primary hover:bg-accent focus-visible:outline-ring"
              aria-label={t("dashboard.bookingsButton") + " · " + p.name}
            >
              <span className="font-medium whitespace-nowrap">{p.name}</span>
              <ChevronRight aria-hidden className="size-4 shrink-0" />
            </button>
          </DialogTrigger>
          <DialogContent className="max-h-[90dvh] grid-cols-[minmax(0,1fr)] overflow-y-auto sm:max-w-5xl sm:p-6">
            <PersonPanel person={p} bookings={bookings} onRelease={onRelease} />
          </DialogContent>
        </Dialog>
      </TableCell>
      <TableCell className="px-3 whitespace-nowrap">{p.role}</TableCell>
      <TableCell className="px-3 whitespace-nowrap">{t(p.external ? "external" : "internal")}</TableCell>
      <TableCell className="px-3 text-right tabular-nums">{p.pending > 0 ? pct(p.pending) : EMPTY_VALUE}</TableCell>
      {p.weeks.map((w, i) => {
        const band = loadBand(w, p.capacity);
        return (
          <TableCell key={i} className="p-0.5">
            <span className={cn("flex h-9 min-w-12 items-center justify-center rounded-sm text-caption font-medium tabular-nums", BAND_CLASS[band])}>
              {band === "NO_CAPACITY" ? t("dashboard.na") : band === "NONE" ? EMPTY_VALUE : pct(Math.round((100 * w) / p.capacity))}
            </span>
          </TableCell>
        );
      })}
    </TableRow>
  );
}

interface PersonPanelProps {
  person: PersonLoad;
  bookings: PersonBooking[];
  onRelease?: ResourceDashboardProps["onRelease"];
}

function PersonPanel({ person, bookings, onRelease }: PersonPanelProps) {
  const t = useTranslations("resources.dashboard");
  const locale = useLocale();
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const release = (b: PersonBooking) =>
    setMessage(onRelease?.(person.name, b.projectCode) ? { ok: true, text: t("released", { name: person.name, project: b.projectCode }) } : { ok: false, text: t("releaseFailed") });
  const pct = (v: number) => formatPercent(v, "percent", locale, 0);
  const share = (v: number) => (person.capacity > 0 ? pct(Math.round((100 * v) / person.capacity)) : t("na"));
  const columns: DataTableColumn<PersonBooking>[] = [
    {
      id: "project",
      header: t("colProject"),
      cell: (b) => (
        <span>
          {b.projectCode} {b.projectName}
          {b.stoppedLifecycle && <span className="text-warning"> ({t(`lifecycle.${b.stoppedLifecycle}`)})</span>}
        </span>
      ),
    },
    { id: "allocation", header: t("colAllocation"), cell: (b) => pct(b.allocation), align: "right" },
    { id: "from", header: t("colFrom"), className: "whitespace-nowrap", cell: (b) => formatDate(b.from, locale) },
    { id: "to", header: t("colTo"), className: "whitespace-nowrap", cell: (b) => formatDate(b.to, locale) },
    { id: "status", header: t("colStatus"), cell: (b) => <StatusBadge label={t(`status.${b.status}`)} tone={b.status === "CONFIRMED" ? "success" : "warning"} /> },
    { id: "days", header: t("colPersonDays"), cell: (b) => (b.personDays === null ? EMPTY_VALUE : formatNumber(b.personDays, locale, 1)), align: "right" },
    ...(onRelease && bookings.some((b) => b.stoppedLifecycle)
      ? [
          {
            id: "release",
            header: t("colAction"),
            align: "center" as const,
            cell: (b: PersonBooking) =>
              b.stoppedLifecycle ? (
                <Button size="sm" variant="outline" onClick={() => release(b)}>
                  {t("release")}
                </Button>
              ) : null,
          },
        ]
      : []),
  ];

  return (
    <>
      <DialogHeader className="pr-6 text-left">
        <DialogTitle>{t("panelTitle", { name: person.name })}</DialogTitle>
        <DialogDescription className="sr-only">{t("panelHint", { role: person.role, now: share(person.weeks[0] ?? 0), peak: share(person.peak) })}</DialogDescription>
      </DialogHeader>
      <DataTable
        className={cn(dashboardTableStyle, "[&_table]:min-w-[48rem]")}
        caption={t("panelTitle", { name: person.name })}
        columns={columns}
        rows={[...bookings].sort((a, b) => b.from.localeCompare(a.from))}
        getRowId={(b) => b.id}
        empty={<EmptyState title={t("panelEmpty")} />}
      />
      {message && (
        <p role="status" className={message.ok ? "text-body text-success" : "text-body text-danger"}>
          {message.text}
        </p>
      )}
    </>
  );
}

function RolesTab({ roles }: { roles: RoleCapacity[] }) {
  const t = useTranslations("resources.dashboard");
  const locale = useLocale();
  const num = (v: number) => formatNumber(v, locale, 1);
  const columns: DataTableColumn<RoleCapacity>[] = [
    { id: "role", header: t("colRole"), cell: (r) => r.role },
    { id: "people", header: t("colPeople"), cell: (r) => r.people, align: "right" },
    { id: "supply", header: t("colSupply"), cell: (r) => num(r.supply), align: "right" },
    { id: "demand", header: t("colDemand"), cell: (r) => num(r.demand), align: "right" },
    {
      id: "gap",
      header: t("colGap"),
      cell: (r) => {
        const gap = Math.abs(r.gap) < 0.05 ? 0 : r.gap;
        return <span className={gap < 0 ? "text-danger" : undefined}>{`${gap > 0 ? "+" : ""}${num(gap)}`}</span>;
      },
      align: "right",
    },
    { id: "action", header: t("colAction"), cell: (r) => <StatusBadge label={t(`roleAction.${r.action}`)} tone={ROLE_TONE[r.action]} /> },
  ];
  return (
    <div className="@container min-w-0">
      <DashboardTable
        caption={t("rolesTitle")}
        columns={columns}
        rows={[...roles].sort((a, b) => a.gap - b.gap)}
        getRowId={(r) => r.role}
        empty={<EmptyState title={t("rolesEmpty")} />}
      />
    </div>
  );
}

function RollingTab({ data }: { data: ResourceDashboardData }) {
  const t = useTranslations("resources.dashboard");
  const locale = useLocale();
  type Row = ResourceDashboardData["rollingOff"][number];
  const columns: DataTableColumn<Row>[] = [
    { id: "person", header: t("colPerson"), cell: (r) => <span className="font-medium">{r.person}</span> },
    { id: "project", header: t("colProject"), cell: (r) => `${r.projectCode} · ${r.projectName}` },
    { id: "allocation", header: t("colAllocation"), cell: (r) => formatPercent(r.allocation, "percent", locale, 0), align: "right" },
    { id: "ends", header: t("colEnds"), className: "whitespace-nowrap", cell: (r) => formatDate(r.ends, locale) },
  ];
  return (
    <div className="@container min-w-0">
      <DashboardTable
        caption={t("rollingTitle")}
        columns={columns}
        rows={[...data.rollingOff].sort((a, b) => a.ends.localeCompare(b.ends))}
        getRowId={(r) => r.id}
        empty={<EmptyState title={t("rollingEmpty")} />}
      />
    </div>
  );
}

function ExceptionsTab({ data }: { data: ResourceDashboardData }) {
  const t = useTranslations("resources.dashboard");
  type Row = ResourceDashboardData["exceptions"][number];
  const columns: DataTableColumn<Row>[] = [
    { id: "kind", header: t("colException"), cell: (r) => <StatusBadge label={t(`exception.${r.kind}`)} tone={EXCEPTION_TONE[r.kind]} /> },
    { id: "subject", header: t("colSubject"), cell: (r) => <span className="font-medium">{r.subject}</span> },
    { id: "detail", header: t("colDetail"), cell: (r) => r.detail },
    { id: "suggestion", header: t("colSuggestion"), cell: (r) => t(`suggestion.${r.kind}`) },
  ];
  return (
    <div className="@container min-w-0">
      <DashboardTable caption={t("exceptionsTitle")} columns={columns} rows={data.exceptions} getRowId={(r) => r.id} empty={<EmptyState title={t("exceptionsEmpty")} />} />
    </div>
  );
}

function Legend({ className, children }: { className: string; children: ReactNode }) {
  return (
    <li className="inline-flex items-center gap-1.5">
      <span className={cn("size-2.5 shrink-0 rounded-sm", className)} aria-hidden />
      {children}
    </li>
  );
}
