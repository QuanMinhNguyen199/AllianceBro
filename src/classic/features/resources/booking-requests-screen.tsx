"use client";

import { useState } from "react";
import { ChevronDown, ClipboardCheck, Clock3, History, ShieldCheck, UserMinus } from "lucide-react";
import { useLocale, useTranslations } from "@/classic/i18n";
import { HeaderTabs } from "@/classic/components/header-tabs";
import type { DataTableColumn } from "@/classic/components/shared/data-table/data-table";
import { InboxTable, TableAction } from "@/classic/components/shared/data-table/inbox-table";
import { getPageCount } from "@/components/shared/data-table/pagination-range";
import { InboxFilters } from "@/classic/components/shared/filters/filter-bar";
import { StatusBadge, type StatusTone } from "@/classic/components/shared/display/status-badge";
import { EmptyState } from "@/classic/components/shared/feedback/empty-state";
import { Button } from "@/classic/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/classic/components/ui/select";
import { Switch } from "@/classic/components/ui/switch";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/classic/components/ui/table";
import { formatDate, formatMoney, formatNumber, formatPercent } from "@/lib/formatters";
import { cn } from "@/lib/utils";
import {
  filterRequests,
  isConflict,
  outlookBand,
  type BookingDecision,
  type BookingQueue,
  type BookingRequest,
  type DecisionOutcome,
  type ReleaseRequest,
} from "@/features/resources/model";
import type { DecisionKind } from "@/features/resources/decisions";
import { DecisionDialog } from "./components/decision-dialog";

const PAGE_SIZE = 10;
const DAY = 86_400_000;
const OUTCOME_TONE: Record<DecisionOutcome, StatusTone> = { CONFIRMED: "success", PARTIAL: "info", DECLINED: "danger", RELEASED: "neutral" };
const OUTLOOK_CLASS = { OK: "bg-success-subtle text-success", HIGH: "bg-warning-subtle text-warning", OVER: "bg-danger-subtle text-danger" } as const;

interface BookingRequestsProps {
  data: BookingQueue;
  today: string;
  // shown only with resources.decide; returns false when nothing was saved
  onDecide?: (request: BookingRequest, kind: DecisionKind, allocation: number, reason: string) => boolean;
  onRelease?: (release: ReleaseRequest) => boolean;
}

export function BookingRequests({ data, today, onDecide, onRelease }: BookingRequestsProps) {
  const t = useTranslations("resources.bookings");
  const locale = useLocale();
  const [openId, setOpenId] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const open = data.requests.find((r) => r.id === openId) ?? null;

  function decide(r: BookingRequest, kind: DecisionKind, allocation: number, reason: string) {
    if (!onDecide?.(r, kind, allocation, reason)) return false;
    setOpenId(null);
    const args = { person: r.person, project: r.projectCode, allocation: formatPercent(allocation, "percent", locale, 0) };
    setMessage(t(kind === "DECLINE" ? "decision.declined" : "decision.confirmed", args));
    return true;
  }

  function release(r: ReleaseRequest) {
    if (!onRelease?.(r)) return;
    setMessage(t("releaseDone", { person: r.person, project: r.projectCode }));
  }

  const [project, setProject] = useState("ALL");
  const [search, setSearch] = useState("");
  const [conflictsOnly, setConflictsOnly] = useState(false);
  const [tab, setTab] = useState("pending");
  const [page, setPage] = useState(1);

  const projects = [...new Set([...data.requests, ...data.releases, ...data.history].map((r) => r.projectCode))].sort();
  const needle = search.toLocaleLowerCase(locale);
  const matches = (r: BookingRequest | ReleaseRequest | BookingDecision) =>
    (project === "ALL" || r.projectCode === project) &&
    [r.person, r.projectCode, ...("role" in r ? [r.role, r.projectName] : [])].some((v) => v.toLocaleLowerCase(locale).includes(needle));
  const pending = data.requests.filter(matches);
  const conflicts = pending.filter(isConflict).length;
  const requests = filterRequests(pending, "ALL", conflictsOnly);
  const releases = data.releases.filter(matches).sort((a, b) => a.from.localeCompare(b.from));
  const history = data.history.filter(matches).sort((a, b) => b.decidedAt.localeCompare(a.decidedAt));
  const filtered = project !== "ALL" || !!needle;
  const people = new Set(requests.map((r) => r.person));
  const outlook = data.outlook.filter((row) => people.has(row.person));
  const pagination = { page, onPageChange: setPage };

  return (
    <HeaderTabs
      label={t("title")}
      tabs={[
        { value: "pending", label: t("tabPending"), icon: Clock3, count: requests.length },
        { value: "releases", label: t("tabReleases"), icon: UserMinus, count: releases.length },
        { value: "history", label: t("tabHistory"), icon: History, count: history.length },
      ]}
      value={tab}
      onChange={(value) => {
        setTab(value);
        setPage(1);
        setMessage(null);
        document.getElementById("main-content")?.scrollTo({ top: 0 });
      }}
    >
      <h1 className="sr-only">{t("title")}</h1>
      <InboxFilters
        search={search}
        searchPlaceholder={t("search")}
        className="sm:[&>div:first-child]:min-w-56"
        onSearchChange={(value) => {
          setSearch(value);
          setPage(1);
        }}
      >
        <Select
          value={project}
          onValueChange={(value) => {
            setProject(value);
            setPage(1);
          }}
        >
          <SelectTrigger className="w-full bg-card data-[size=default]:h-control sm:w-48" aria-label={t("projectLabel")}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">{t("allProjects")}</SelectItem>
            {projects.map((code) => <SelectItem key={code} value={code}>{code}</SelectItem>)}
          </SelectContent>
        </Select>
        {tab === "pending" && (
          <label className="flex min-h-control w-full cursor-pointer items-center gap-3 rounded-lg border bg-card px-3 text-body sm:w-auto">
            <Switch
              checked={conflictsOnly}
              onCheckedChange={(value) => {
                setConflictsOnly(value);
                setPage(1);
              }}
            />
            {t("conflictsOnly", { count: conflicts })}
          </label>
        )}
      </InboxFilters>

      {message && (
        <p role="status" className="rounded-lg border border-success-border bg-success-subtle px-4 py-3 text-body text-success">
          {message}
        </p>
      )}
      {onDecide && open && (
        <DecisionDialog
          key={open.id}
          request={open}
          onDecide={(kind, allocation, reason) => decide(open, kind, allocation, reason)}
          onClose={() => setOpenId(null)}
        />
      )}

      {tab === "pending" && (
        <>
          <PendingTable
            {...pagination}
            rows={requests}
            onOpen={onDecide ? (r) => setOpenId(r.id) : undefined}
            today={today}
            filtered={filtered || conflictsOnly}
          />
          {outlook.length > 0 && <Outlook weeks={data.outlookWeeks} rows={outlook} />}
          {requests.length > 0 && <BookingRules />}
        </>
      )}
      {tab === "releases" && releases.length > 0 && (
        <p className="rounded-lg border bg-card px-4 py-3 text-body text-ink-secondary">{t("releasesHint")}</p>
      )}
      {tab === "releases" && <ReleasesTable {...pagination} rows={releases} filtered={filtered} onRelease={onRelease ? release : undefined} />}
      {tab === "history" && <HistoryTable {...pagination} rows={history} filtered={filtered} />}
    </HeaderTabs>
  );
}

interface ListProps<T> {
  rows: T[];
  page: number;
  onPageChange: (page: number) => void;
  filtered: boolean;
}

function BookingTable<T extends { id: string }>({
  rows, page, onPageChange, filtered, title, columns, empty, onRowClick, hint,
}: ListProps<T> & {
  title: string;
  columns: DataTableColumn<T>[];
  empty: string;
  hint?: string;
  onRowClick?: (row: T) => void;
}) {
  const t = useTranslations("resources.bookings");
  const current = Math.min(page, getPageCount(rows.length, PAGE_SIZE));
  return (
    <InboxTable
      title={title}
      columns={columns}
      rows={rows.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE)}
      getRowId={(r) => r.id}
      onRowClick={onRowClick}
      empty={<EmptyState variant={filtered ? "no-results" : "no-data"} description={filtered ? undefined : empty} />}
      page={current}
      pageSize={PAGE_SIZE}
      total={rows.length}
      totalLabel={[hint, t("total", { count: rows.length })].filter(Boolean).join(" · ")}
      onPageChange={onPageChange}
    />
  );
}

function PendingTable(props: ListProps<BookingRequest> & { onOpen?: (r: BookingRequest) => void; today: string }) {
  const t = useTranslations("resources.bookings");
  const locale = useLocale();
  const pct = (v: number) => formatPercent(v, "percent", locale, 0);
  const money = (v: number) => formatMoney(v, "EUR", locale);

  const periodNote = (r: BookingRequest) => {
    const days = Math.round((Date.parse(r.from) - Date.parse(props.today)) / DAY);
    if (days <= 0) return t("started", { date: formatDate(r.from, locale) });
    if (days <= 14) return t("startsIn", { count: days });
    return t("requested", { date: formatDate(r.requestedAt, locale) });
  };

  const columns: DataTableColumn<BookingRequest>[] = [
    {
      id: "person",
      header: t("colPerson"),
      className: "w-full wrap-anywhere @lg:w-[44%] @3xl:w-[25%]",
      cell: (r) => (
        <div className="flex flex-col">
          <span className="font-medium">{r.person}</span>
          <span className="text-caption text-ink-secondary">{r.role}</span>
          <span className="text-caption text-ink-secondary">{t("personLine", { days: formatNumber(r.manDays, locale, Number.isInteger(r.manDays) ? 0 : 1), cost: money(r.estimatedCost) })}</span>
        </div>
      ),
    },
    { id: "project", header: t("colProject"), className: "whitespace-nowrap font-medium", cell: (r) => r.projectCode },
    { id: "asked", header: t("colAsked"), cell: (r) => <><span className="@3xl:hidden">{t("colAsked")} · </span>{pct(r.allocation)}</>, align: "center" },
    {
      id: "period",
      header: t("colPeriod"),
      className: "w-full @lg:w-[44%] @3xl:w-[27%]",
      cell: (r) => (
        <div className="flex flex-col">
          <span>
            {formatDate(r.from, locale)} – {formatDate(r.to, locale)}
          </span>
          <span className="text-caption text-ink-secondary">
            {t("weeks", { count: r.weeks })} · {periodNote(r)}
          </span>
        </div>
      ),
    },
    {
      id: "load",
      header: t("colLoad"),
      className: "wrap-anywhere",
      cell: (r) => {
        const after = r.peakLoad + r.allocation;
        return (
          <div className="flex flex-col">
            <span className={cn("font-medium tabular-nums", after > 100 && "text-danger")}>
              {t("loadChange", { before: pct(r.peakLoad), after: pct(after) })}
              {after > 100 && ` · ${t("overCapacity")}`}
            </span>
            <span className={cn("text-caption", r.remainingBudget !== null && r.estimatedCost > r.remainingBudget ? "text-warning" : "text-ink-secondary")}>
              {r.remainingBudget === null
                ? t("budgetNone")
                : r.estimatedCost > r.remainingBudget
                  ? t("budgetOver", { amount: money(r.remainingBudget) })
                  : t("budgetOk")}
            </span>
          </div>
        );
      },
    },
    ...(props.onOpen
      ? [
          {
            id: "action",
            header: t("decision.colAction"),
            align: "center" as const,
            className: "w-px @max-3xl:ml-auto @max-3xl:w-auto",
            cell: (r: BookingRequest) => (
              <TableAction label={t("decision.decide")} context={r.person + " · " + r.projectCode} onClick={() => props.onOpen?.(r)}>
                <ClipboardCheck aria-hidden />
              </TableAction>
            ),
          },
        ]
      : []),
  ];

  return (
    <BookingTable
      {...props}
      title={t("pendingTitle")}
      columns={columns}
      onRowClick={props.onOpen}
      empty={t("pendingEmpty")}
    />
  );
}

function Outlook({ weeks, rows }: { weeks: string[]; rows: BookingQueue["outlook"] }) {
  const t = useTranslations("resources.bookings");
  const locale = useLocale();
  const pct = (v: number) => formatPercent(v, "percent", locale, 0);
  return (
    <section className="flex min-w-0 flex-col gap-4 rounded-lg border bg-card p-4 xl:p-6">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 className="text-card-title font-semibold">{t("outlookTitle")}</h2>
        <p className="text-caption text-ink-secondary">{t("outlookHint")}</p>
      </div>
      <Table className="tabular-nums">
        <caption className="sr-only">{t("outlookTitle")}</caption>
        <TableHeader>
          <TableRow className="border-0 hover:bg-transparent">
            <TableHead className="sticky left-0 z-10 w-44 min-w-28 bg-card pl-0 font-medium text-ink-secondary">
              {t("colName")}
            </TableHead>
            {weeks.map((week) => (
              <TableHead key={week} className="px-1 text-center text-caption font-medium whitespace-nowrap text-ink-secondary">
                <time dateTime={week} title={formatDate(week, locale)}>{formatDate(week, locale).slice(0, 5)}</time>
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((row) => (
            <TableRow key={row.person} className="border-0 hover:bg-transparent">
              <TableCell className="sticky left-0 z-10 bg-card py-2 pl-0 font-medium whitespace-normal wrap-anywhere">{row.person}</TableCell>
              {row.confirmed.map((confirmed, i) => {
                const label = t("outlookCell", { confirmed: pct(confirmed), requested: pct(row.requested[i]) });
                return (
                  <TableCell key={weeks[i]} className="p-0.5">
                    <span className="sr-only">{label}</span>
                    <span
                      aria-hidden
                      title={label}
                      className={cn("flex h-10 min-w-20 items-center justify-center gap-1 rounded-sm px-2 text-caption font-medium", OUTLOOK_CLASS[outlookBand(confirmed)])}
                    >
                      {pct(confirmed)}
                      {row.requested[i] > 0 && <span className="text-ink-secondary">+{row.requested[i]}</span>}
                    </span>
                  </TableCell>
                );
              })}
            </TableRow>
          ))}
        </TableBody>
      </Table>
      <p className="text-caption text-ink-secondary">{t("outlookLegend")}</p>
    </section>
  );
}

function BookingRules() {
  const t = useTranslations("resources.bookings");
  return (
    <details className="group rounded-lg border bg-card px-4 text-body xl:px-6">
      <summary className="flex min-h-14 cursor-pointer list-none items-center gap-2 font-medium">
        <ShieldCheck aria-hidden className="size-4 text-primary" />
        {t("governanceTitle")}
        <ChevronDown aria-hidden className="ml-auto size-4 group-open:rotate-180" />
      </summary>
      <p className="border-t pt-4">{t("pendingRules")}</p>
      <ul className="list-disc space-y-2 py-4 pl-5 text-ink-secondary">
        {(["0", "1", "2", "3"] as const).map((k) => (
          <li key={k}>{t(`governance.${k}`)}</li>
        ))}
      </ul>
    </details>
  );
}

function ReleasesTable({ onRelease, ...props }: ListProps<ReleaseRequest> & { onRelease?: (r: ReleaseRequest) => void }) {
  const t = useTranslations("resources.bookings");
  const locale = useLocale();
  const columns: DataTableColumn<ReleaseRequest>[] = [
    { id: "person", header: t("colName"), className: "w-full wrap-anywhere @lg:w-auto @3xl:w-[22%]", cell: (r) => <span className="font-medium">{r.person}</span> },
    { id: "project", header: t("colProject"), className: "whitespace-nowrap font-medium", cell: (r) => r.projectCode },
    {
      id: "detail",
      header: t("colPeriod"),
      cell: (r) =>
        t("releaseLine", {
          allocation: formatPercent(r.allocation, "percent", locale, 0),
          from: formatDate(r.from, locale),
          to: formatDate(r.to, locale),
          weeks: t("weeks", { count: r.weeks }),
        }),
    },
    ...(onRelease
      ? [
          {
            id: "action",
            header: t("decision.colAction"),
            align: "center" as const,
            className: "w-px @max-3xl:ml-auto @max-3xl:w-auto",
            cell: (r: ReleaseRequest) => (
              <Button size="sm" variant="outline" className="text-primary" onClick={() => onRelease(r)}>
                <UserMinus aria-hidden />
                {t("release")}
              </Button>
            ),
          },
        ]
      : []),
  ];
  return (
    <BookingTable {...props} title={t("releasesTitle")} columns={columns} empty={t("releasesEmpty")} />
  );
}

function HistoryTable(props: ListProps<BookingDecision>) {
  const t = useTranslations("resources.bookings");
  const locale = useLocale();
  const columns: DataTableColumn<BookingDecision>[] = [
    { id: "decided", header: t("colDecided"), className: "whitespace-nowrap", cell: (r) => <><span className="@3xl:hidden">{t("colDecided")} · </span>{formatDate(r.decidedAt, locale)}</> },
    { id: "person", header: t("colName"), className: "w-full wrap-anywhere @lg:w-auto @3xl:w-[22%]", cell: (r) => <span className="font-medium">{r.person}</span> },
    { id: "project", header: t("colProject"), className: "whitespace-nowrap font-medium", cell: (r) => r.projectCode },
    {
      id: "period",
      header: t("colPeriod"),
      cell: (r) => t("periodLine", { from: formatDate(r.from, locale), to: formatDate(r.to, locale), allocation: formatPercent(r.allocation, "percent", locale, 0) }),
    },
    { id: "outcome", header: t("colOutcome"), cell: (r) => <StatusBadge label={t(`outcome.${r.outcome}`)} tone={OUTCOME_TONE[r.outcome]} /> },
    { id: "note", header: t("colNote"), className: "wrap-anywhere @max-3xl:empty:hidden @3xl:w-[26%]", cell: (r) => r.note },
  ];
  return (
    <BookingTable {...props} title={t("historyTitle")} hint={t("historyHint")} columns={columns} empty={t("historyEmpty")} />
  );
}
