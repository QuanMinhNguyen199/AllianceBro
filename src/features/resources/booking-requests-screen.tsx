"use client";

import { useState } from "react";
import { Button, Select, Switch, Table } from "@mantine/core";
import { UserMinus } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { TableFrame } from "@/components/shared/data-table/table-frame";
import { PageTabs } from "@/components/page-tabs";
import type { DataTableColumn } from "@/components/shared/data-table/data-table";
import { InboxTable } from "@/components/shared/data-table/inbox-table";
import { RowOpener } from "@/components/shared/data-table/row-actions";
import { getPageCount } from "@/components/shared/data-table/pagination-range";
import { InboxFilters } from "@/components/shared/filters/filter-bar";
import { StatusBadge, type StatusTone } from "@/components/shared/display/status-badge";
import { FlaggedDate } from "@/components/shared/display/flagged-date";
import { EmptyState } from "@/components/shared/feedback/empty-state";
import { formatDate, formatMoney, formatNumber, formatPercent } from "@/lib/formatters";
import { cn } from "@/lib/utils";
import {
  filterRequests,
  outlookBand,
  type BookingDecision,
  type BookingQueue,
  type BookingRequest,
  type DecisionOutcome,
  type ReleaseRequest,
} from "./model";
import type { DecisionKind } from "./decisions";
import { DecisionDialog } from "./components/decision-dialog";
import { Section } from "@/components/shared/display/section";
import type { ReactNode } from "react";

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
  const requests = filterRequests(pending, "ALL", conflictsOnly);
  const releases = data.releases.filter(matches).sort((a, b) => a.from.localeCompare(b.from));
  const history = data.history.filter(matches).sort((a, b) => b.decidedAt.localeCompare(a.decidedAt));
  const filtered = project !== "ALL" || !!needle;
  const people = new Set(requests.map((r) => r.person));
  const outlook = data.outlook.filter((row) => people.has(row.person));
  const pagination = { page, onPageChange: setPage };

  return (
    <PageTabs
      actions={
        <InboxFilters
          search={search}
          searchPlaceholder={t("search")}
          className="grow sm:[&>div:first-child]:min-w-56"
          onSearchChange={(value) => {
            setSearch(value);
            setPage(1);
          }}
        >
          <Select
            aria-label={t("projectLabel")}
            className="sm:w-48"
            data={[
              { value: "ALL", label: t("allProjects") },
              ...projects.map(code => ({ value: code, label: code })),
            ]}
            value={project}
            onChange={value => {
              if (!value) return;
              setProject(value);
              setPage(1);
            }}
          />
          {tab === "pending" && (
            <Switch
              className="flex min-h-control w-full items-center rounded-lg border bg-card px-3 sm:w-auto"
              checked={conflictsOnly}
              onChange={(event) => {
                setConflictsOnly(event.currentTarget.checked);
                setPage(1);
              }}
              label={t("conflictsOnly")}
            />
          )}
        </InboxFilters>
      }
      label={t("title")}
      tabs={[
        { value: "pending", label: t("tabPending"), waiting: data.requests.length },
        { value: "releases", label: t("tabReleases"), waiting: data.releases.length },
        { value: "history", label: t("tabHistory") },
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
        </>
      )}
      {tab === "releases" && <ReleasesTable {...pagination} rows={releases} filtered={filtered} onRelease={onRelease ? release : undefined} />}
      {tab === "history" && <HistoryTable {...pagination} rows={history} filtered={filtered} />}
    </PageTabs>
  );
}

interface ListProps<T> {
  rows: T[];
  page: number;
  onPageChange: (page: number) => void;
  filtered: boolean;
}

function BookingTable<T extends { id: string }>({
  rows, page, onPageChange, filtered, title, columns, empty,
}: ListProps<T> & {
  title: string;
  columns: DataTableColumn<T>[];
  empty: string;
}) {
  const current = Math.min(page, getPageCount(rows.length, PAGE_SIZE));
  return (
    <InboxTable
      title={title}
      columns={columns}
      rows={rows.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE)}
      getRowId={(r) => r.id}
      empty={<EmptyState variant={filtered ? "no-results" : "no-data"} title={filtered ? undefined : empty} />}
      page={current}
      pageSize={PAGE_SIZE}
      total={rows.length}
      onPageChange={onPageChange}
    />
  );
}

function PendingTable(props: ListProps<BookingRequest> & { onOpen?: (r: BookingRequest) => void; today: string }) {
  const t = useTranslations("resources.bookings");
  const locale = useLocale();
  const pct = (v: number) => formatPercent(v, "percent", locale, 0);
  const money = (v: number) => formatMoney(v, "EUR", locale);

  const cell = (label: string, value: ReactNode) => <><span className="text-muted-foreground @3xl:hidden">{label} </span>{value}</>;

  const columns: DataTableColumn<BookingRequest>[] = [
    { id: "person", header: t("colName"), className: "w-full whitespace-nowrap @3xl:w-auto", cell: (r) => (
      props.onOpen ? <RowOpener aria-haspopup="dialog" onClick={() => props.onOpen?.(r)}>{r.person}</RowOpener> : <span className="font-medium">{r.person}</span>
    ) },
    {
      id: "period",
      header: t("colPeriod"),
      className: "whitespace-nowrap tabular-nums",
      cell: (r) => {
        const soon = Date.parse(r.from) - Date.parse(props.today) <= 14 * DAY;
        return <FlaggedDate compact date={`${formatDate(r.from, locale)} – ${formatDate(r.to, locale)}`} {...(soon ? { status: t("startsSoon"), tone: "warning" } : {})} />;
      },
    },
    {
      id: "load",
      header: t("colLoad"),
      align: "right",
      className: "whitespace-nowrap tabular-nums",
      cell: (r) => {
        const after = r.peakLoad + r.allocation;
        return cell(t("colLoad"), (
          <span className={after > 100 ? "font-semibold text-danger" : undefined}>
            {t("loadChange", { before: pct(r.peakLoad), after: pct(after) })}
            {after > 100 && <span className="sr-only">{t("overCapacity")}</span>}
          </span>
        ));
      },
    },
    { id: "project", header: t("colProject"), className: "whitespace-nowrap", cell: (r) => r.projectCode },
    { id: "role", header: t("colRole"), className: "@3xl:whitespace-normal", cell: (r) => r.role },
    { id: "days", header: t("colDays"), align: "right", className: "whitespace-nowrap tabular-nums", cell: (r) => cell(t("colDays"), formatNumber(r.manDays, locale, Number.isInteger(r.manDays) ? 0 : 1)) },
    {
      id: "cost",
      header: t("colCost"),
      align: "right",
      className: "whitespace-nowrap tabular-nums",
      cell: (r) => {
        const over = r.remainingBudget !== null && r.estimatedCost > r.remainingBudget;
        return cell(t("colCost"), (
          <FlaggedDate compact date={money(r.estimatedCost)} {...(over ? { status: t("costOver"), tone: "danger" } : {})} />
        ));
      },
    },
  ];

  return (
    <BookingTable
      {...props}
      title={t("pendingTitle")}
      columns={columns}
      empty={t("pendingEmpty")}
    />
  );
}

function Outlook({ weeks, rows }: { weeks: string[]; rows: BookingQueue["outlook"] }) {
  const t = useTranslations("resources.bookings");
  const locale = useLocale();
  const pct = (v: number) => formatPercent(v, "percent", locale, 0);
  return (
    <Section title={t("outlookTitle")}>
      <TableFrame className="tabular-nums">
        <caption className="sr-only">{t("outlookTitle")}</caption>
        <Table.Thead>
          <Table.Tr className="border-0 hover:bg-transparent">
            <Table.Th className="sticky left-0 z-10 w-44 min-w-28 bg-card pl-0 font-medium text-ink-secondary">
              {t("colName")}
            </Table.Th>
            {weeks.map((week) => (
              <Table.Th key={week} className="px-1 text-center text-caption font-medium whitespace-nowrap text-ink-secondary">
                <time dateTime={week} title={formatDate(week, locale)}>{formatDate(week, locale).slice(0, 5)}</time>
              </Table.Th>
            ))}
          </Table.Tr>
        </Table.Thead>
        <Table.Tbody>
          {rows.map((row) => (
            <Table.Tr key={row.person} className="border-0 hover:bg-transparent">
              <Table.Td className="sticky left-0 z-10 bg-card pl-0 font-medium whitespace-normal wrap-anywhere">{row.person}</Table.Td>
              {row.confirmed.map((confirmed, i) => {
                const label = t("outlookCell", { confirmed: pct(confirmed), requested: pct(row.requested[i]) });
                return (
                  <Table.Td key={weeks[i]} className="p-0.5">
                    <span className="sr-only">{label}</span>
                    <span
                      aria-hidden
                      title={label}
                      className={cn("flex h-10 min-w-20 items-center justify-center gap-1 rounded-sm px-2 text-caption font-medium", OUTLOOK_CLASS[outlookBand(confirmed)])}
                    >
                      {pct(confirmed)}
                      {row.requested[i] > 0 && <span className="text-ink-secondary">+{row.requested[i]}</span>}
                    </span>
                  </Table.Td>
                );
              })}
            </Table.Tr>
          ))}
        </Table.Tbody>
      </TableFrame>
    </Section>
  );
}

function ReleasesTable({ onRelease, ...props }: ListProps<ReleaseRequest> & { onRelease?: (r: ReleaseRequest) => void }) {
  const t = useTranslations("resources.bookings");
  const locale = useLocale();
  const columns: DataTableColumn<ReleaseRequest>[] = [
    { id: "person", header: t("colName"), className: "w-full wrap-anywhere @lg:w-auto @3xl:w-[22%]", cell: (r) => <span className="font-medium">{r.person}</span> },
    { id: "project", header: t("colProject"), className: "whitespace-nowrap font-medium", cell: (r) => r.projectCode },
    { id: "period", header: t("colPeriod"), className: "whitespace-nowrap tabular-nums", cell: (r) => `${formatDate(r.from, locale)} – ${formatDate(r.to, locale)}` },
    { id: "allocation", header: t("colAllocation"), align: "right", className: "tabular-nums", cell: (r) => formatPercent(r.allocation, "percent", locale, 0) },
    ...(onRelease
      ? [
          {
            id: "action",
            header: t("decision.colAction"),
            align: "center" as const,
            className: "w-px @max-3xl:ml-auto @max-3xl:w-auto",
            cell: (r: ReleaseRequest) => (
              <Button size="xs" variant="default" className="text-primary" onClick={() => onRelease(r)} leftSection={<UserMinus aria-hidden />}>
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
    { id: "person", header: t("colName"), className: "w-full wrap-anywhere @lg:w-auto @3xl:w-[22%]", cell: (r) => <span className="font-medium">{r.person}</span> },
    { id: "outcome", header: t("colOutcome"), cell: (r) => <StatusBadge label={t(`outcome.${r.outcome}`)} tone={OUTCOME_TONE[r.outcome]} /> },
    { id: "decided", header: t("colDecided"), className: "whitespace-nowrap", cell: (r) => <><span className="@3xl:hidden">{t("colDecided")} · </span>{formatDate(r.decidedAt, locale)}</> },
    { id: "project", header: t("colProject"), className: "whitespace-nowrap font-medium", cell: (r) => r.projectCode },
    { id: "period", header: t("colPeriod"), className: "whitespace-nowrap tabular-nums", cell: (r) => `${formatDate(r.from, locale)} – ${formatDate(r.to, locale)}` },
    { id: "allocation", header: t("colAllocation"), align: "right", className: "tabular-nums", cell: (r) => formatPercent(r.allocation, "percent", locale, 0) },
    { id: "note", header: t("colNote"), className: "wrap-anywhere @max-3xl:empty:hidden @3xl:w-[26%]", cell: (r) => r.note },
  ];
  return (
    <BookingTable {...props} title={t("historyTitle")} columns={columns} empty={t("historyEmpty")} />
  );
}
