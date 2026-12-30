"use client";

import { useId, useState } from "react";
import { ClipboardCheck, Eye, FileCheck, History, Hourglass, Inbox, PauseCircle, Undo2, Wallet } from "lucide-react";
import { useLocale, useTranslations } from "@/classic/i18n";
import { useSearchParams } from "next/navigation";
import { HeaderTabs } from "@/classic/components/header-tabs";
import { InboxTable, TableAction } from "@/classic/components/shared/data-table/inbox-table";
import type { DataTableColumn } from "@/classic/components/shared/data-table/data-table";
import { Pagination } from "@/classic/components/shared/data-table/pagination";
import { InboxFilters } from "@/classic/components/shared/filters/filter-bar";
import { SummaryFilter } from "@/classic/components/shared/filters/summary-filter";
import { StatusBadge, type StatusTone } from "@/classic/components/shared/display/status-badge";
import { EmptyState } from "@/classic/components/shared/feedback/empty-state";
import { Button } from "@/classic/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/classic/components/ui/select";
import { EMPTY_VALUE, formatDateTime, formatMoney } from "@/lib/formatters";
import type {
  FundingDecisionType,
  FundingHistoryItem,
  FundingOverview as FundingOverviewData,
  FundingQueueItem,
  FundingQueueStatus,
  RemainingBudgetHandling,
  StoppedProjectItem,
} from "@/features/finance/types";
import { handlingValid } from "@/features/finance/funding-review";

const PAGE_SIZE = 10;
const CURRENCY = "EUR";

const filters = [
  { value: "", label: "funding.total", icon: Inbox, tone: "neutral" },
  { value: "AWAITING", label: "funding.statusAWAITING", icon: Hourglass, tone: "info" },
  { value: "AWAITING_CONDITIONS", label: "funding.statusAWAITING_CONDITIONS", icon: FileCheck, tone: "warning" },
  { value: "RETURNED", label: "funding.statusRETURNED", icon: Undo2, tone: "danger" },
] as const;

const normalize = (text: string) => text.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "").replaceAll("đ", "d");

const QUEUE_STATUS = {
  AWAITING: { key: "funding.statusAWAITING", tone: "info" },
  AWAITING_CONDITIONS: { key: "funding.statusAWAITING_CONDITIONS", tone: "warning" },
  RETURNED: { key: "funding.statusRETURNED", tone: "danger" },
} as const satisfies Record<FundingQueueStatus, { key: string; tone: StatusTone }>;

const DECISION = {
  GO: { key: "funding.decisionGO", tone: "success" },
  RETURNED: { key: "funding.decisionRETURNED", tone: "danger" },
} as const satisfies Record<FundingDecisionType, { key: string; tone: StatusTone }>;

const HANDLING = {
  RETURN_TO_FINANCE: "funding.handlingRETURN_TO_FINANCE",
  KEEP_IN_SHARED_FUND: "funding.handlingKEEP_IN_SHARED_FUND",
  MOVE_TO_BUCKET: "funding.handlingMOVE_TO_BUCKET",
} as const satisfies Record<RemainingBudgetHandling, string>;

const pageOf = <T,>(rows: T[], page: number) => rows.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

interface FundingOverviewProps {
  data: FundingOverviewData;
  onReview: (projectId: string, page: number) => void;
  // list page lives in the URL so the detail can link back to it
  listPage: number;
  onConfirmHandling?: StoppedRowProps["onConfirm"];
  // confirmation shown after a GO, already translated
  notice?: string | null;
}

export function FundingOverview({ data, onReview, notice, listPage, onConfirmHandling }: FundingOverviewProps) {
  const t = useTranslations("finance");
  const locale = useLocale();
  const money = (value: number | null) => formatMoney(value, CURRENCY, locale);
  const params = useSearchParams();
  const tab = params.get("tab");
  const view = tab === "history" || tab === "stopped" ? tab : "queue";
  const query = params.get("q") ?? "";
  const needle = normalize(query.trim());
  const matches = (...fields: (string | null)[]) => !needle || fields.some(field => field && normalize(field).includes(needle));
  const status = filters.find(f => f.value === params.get("status"))?.value ?? "";
  const asc = params.get("sort") === "asc";
  const queue = data.queue.filter(r => (!status || r.status === status) && matches(r.code, r.name, r.businessCaseName))
    .sort((a, b) => a.code.localeCompare(b.code));
  const history = data.history.filter(r => matches(r.projectCode, r.projectName, r.decidedBy))
    .sort((a, b) => (asc ? 1 : -1) * a.decidedAt.localeCompare(b.decidedAt));
  const stopped = data.stopped.filter(p => matches(p.code, p.name)).sort((a, b) => a.code.localeCompare(b.code));

  function update(changes: Record<string, string>) {
    const url = new URL(window.location.href);
    url.searchParams.delete("page");
    url.searchParams.delete("decided");
    for (const [key, value] of Object.entries(changes)) {
      if (value) url.searchParams.set(key, value);
      else url.searchParams.delete(key);
    }
    window.history.replaceState(null, "", url);
  }

  const total = view === "history" ? history.length : view === "stopped" ? stopped.length : queue.length;
  const page = Math.min(listPage, Math.max(1, Math.ceil(total / PAGE_SIZE)));
  const pagination = {
    page, pageSize: PAGE_SIZE, total,
    totalLabel: t(view === "history" ? "funding.decisionCount" : "funding.projectCount", { total }),
    onPageChange: (next: number) => update({ page: next === 1 ? "" : String(next) }),
  };
  const empty = needle || (view === "queue" && status)
    ? <EmptyState variant="no-results" />
    : <EmptyState description={t(`funding.${view}Empty`)} />;

  const queueColumns: DataTableColumn<FundingQueueItem>[] = [
    {
      id: "name", header: t("funding.colProject"), className: "@max-3xl:-order-1 @max-3xl:min-w-0 @max-3xl:flex-1 @3xl:w-[25%]",
      cell: r => <ProjectName name={r.name} code={r.code} />,
    },
    {
      id: "businessCase", header: t("funding.colBusinessCase"), className: "w-full whitespace-normal wrap-anywhere @max-3xl:text-caption @max-3xl:text-ink-secondary @3xl:w-[20%]",
      cell: r => r.businessCaseName ?? EMPTY_VALUE,
    },
    {
      id: "businessCaseCost", header: t("funding.colBusinessCaseCost"), align: "right", className: "whitespace-normal tabular-nums",
      cell: r => <><span className="block text-left text-caption text-muted-foreground @3xl:hidden">{t("funding.colBusinessCaseCost")}</span>{money(r.businessCaseCost)}</>,
    },
    {
      id: "resourceCost", header: t("funding.colResources"), align: "right", className: "whitespace-normal tabular-nums",
      cell: r => <><span className="block text-left text-caption text-muted-foreground @3xl:hidden">{t("funding.colResources")}</span>{money(r.resourceCost)}</>,
    },
    {
      id: "status", header: t("funding.colStatus"), className: "@3xl:w-[19%]",
      cell: r => <StatusBadge className="whitespace-normal py-0.5" label={t(QUEUE_STATUS[r.status].key)} tone={QUEUE_STATUS[r.status].tone} />,
    },
    {
      id: "action", header: t("funding.actions"), align: "center", className: "ml-auto @max-3xl:-order-1 @3xl:w-20",
      cell: r => (
        <TableAction label={t("funding.review")} context={r.code} onClick={() => onReview(r.projectId, page)}>
          {r.status === "RETURNED" ? <Eye aria-hidden /> : <ClipboardCheck aria-hidden />}
        </TableAction>
      ),
    },
  ];

  const historyColumns: DataTableColumn<FundingHistoryItem>[] = [
    {
      id: "project", header: t("funding.colProject"), className: "w-full @3xl:w-[23%]",
      cell: r => <ProjectName name={r.projectName} code={r.projectCode} />,
    },
    {
      id: "date", header: t("funding.colDate"), sortable: true, className: "@3xl:w-[16%] tabular-nums",
      cell: r => formatDateTime(r.decidedAt, locale),
    },
    {
      id: "decision", header: t("funding.colDecision"), className: "@3xl:w-[21%]",
      cell: r => (
        <div className="flex flex-col items-start gap-1">
          <StatusBadge className="whitespace-normal py-0.5" label={t(DECISION[r.decision].key)} tone={DECISION[r.decision].tone} />
          <span className="text-caption text-ink-secondary">
            {r.decision === "GO"
              ? `${r.costCenterCode ?? EMPTY_VALUE} · ${money(r.allocatedBudget)}`
              : t(r.resolved ? "funding.returnResolved" : "funding.returnOpen")}
          </span>
        </div>
      ),
    },
    { id: "decidedBy", header: t("funding.colBy"), className: "whitespace-normal @3xl:w-[16%]", cell: r => r.decidedBy ?? EMPTY_VALUE },
    { id: "comment", header: t("funding.colComment"), className: "wrap-anywhere @max-3xl:w-full @max-3xl:text-ink-secondary", cell: r => r.comment ?? EMPTY_VALUE },
  ];

  return (
    <HeaderTabs
      label={t("funding.title")}
      value={view}
      onChange={next => update({ tab: next === "queue" ? "" : next, q: "", status: "", sort: "" })}
      tabs={[
        { value: "queue", label: t("funding.queueTab"), icon: Inbox, count: data.queue.length },
        { value: "history", label: t("funding.historyTab"), icon: History, count: data.history.length },
        { value: "stopped", label: t("funding.stoppedTab"), icon: PauseCircle, count: data.stopped.length },
      ]}
    >
      <h1 className="sr-only">{t("funding.title")}</h1>
      {notice && (
        <div role="status" className="rounded-lg border border-success-border bg-success-subtle px-4 py-3 text-body text-success">
          {notice}
        </div>
      )}
      {view === "queue" && (
        <div className="grid grid-cols-2 gap-3 xl:grid-cols-4 2xl:gap-4">
          {filters.map(f => (
            <SummaryFilter key={f.value} label={t(f.label)} icon={f.icon} tone={f.tone}
              count={f.value ? data.queue.filter(r => r.status === f.value).length : data.queue.length}
              selected={status === f.value} onSelect={() => update({ status: f.value })} />
          ))}
        </div>
      )}
      <div className="flex flex-wrap items-center gap-3">
        {view === "queue" && (
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-ink-secondary">
            <Wallet aria-hidden className="size-4 text-primary" />
            {t("funding.toAllocate", { count: data.summary.awaitingCount })}
            <strong className="text-foreground tabular-nums">{money(data.summary.queueBusinessCaseCost)}</strong>
          </div>
        )}
        {view === "stopped" && <p className="text-sm text-ink-secondary">{t("funding.stoppedHint")}</p>}
        <InboxFilters key={view} className="min-w-0 grow basis-72" search={query}
          searchPlaceholder={t(`funding.${view}Search`)} onSearchChange={q => update({ q })} />
      </div>
      {view === "queue" && (
        <InboxTable {...pagination} title={t("funding.queueTitle")} columns={queueColumns}
          rows={pageOf(queue, page)} getRowId={r => r.projectId} onRowClick={r => onReview(r.projectId, page)} empty={empty} />
      )}
      {view === "history" && (
        <InboxTable {...pagination} title={t("funding.historyTitle")} columns={historyColumns}
          sort={{ columnId: "date", direction: asc ? "asc" : "desc" }}
          onSortChange={() => update({ sort: asc ? "" : "asc" })}
          rows={pageOf(history, page)} getRowId={r => r.id} empty={empty} />
      )}
      {view === "stopped" && (
        <section aria-label={t("funding.stoppedTitle")} className="rounded-lg border bg-card px-4 xl:px-6">
          {stopped.length ? (
            <>
              <ul className="divide-y border-b">
                {pageOf(stopped, page).map(p => (
                  <StoppedRow key={p.projectId} project={p} buckets={data.buckets} onConfirm={onConfirmHandling} />
                ))}
              </ul>
              <Pagination {...pagination} />
            </>
          ) : empty}
        </section>
      )}
    </HeaderTabs>
  );
}

function ProjectName({ name, code }: { name: string; code: string }) {
  return (
    <div className="wrap-anywhere">
      <p className="font-medium">{name}</p>
      <p className="text-caption text-ink-secondary">{code}</p>
    </div>
  );
}

const HANDLING_OPTIONS = ["RETURN_TO_FINANCE", "KEEP_IN_SHARED_FUND", "MOVE_TO_BUCKET"] as const;

interface StoppedRowProps {
  project: StoppedProjectItem;
  buckets: FundingOverviewData["buckets"];
  // returns a translated result message, or null when nothing was saved
  onConfirm?: (project: StoppedProjectItem, handling: RemainingBudgetHandling, targetBucket: string | null) => string | null;
}

function StoppedRow({ project: p, buckets, onConfirm }: StoppedRowProps) {
  const t = useTranslations("finance");
  const locale = useLocale();
  const ids = { handling: useId(), bucket: useId() };
  const [handling, setHandling] = useState<RemainingBudgetHandling>(p.handling ?? "RETURN_TO_FINANCE");
  const [bucket, setBucket] = useState<string | null>(p.targetBucketCode);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const target = buckets.find(b => b.code === p.targetBucketCode);

  function confirm() {
    if (!handlingValid(handling, bucket)) return setMessage({ ok: false, text: t("funding.needBucket") });
    const result = onConfirm?.(p, handling, handling === "MOVE_TO_BUCKET" ? bucket : null) ?? null;
    if (result) setMessage({ ok: true, text: result });
  }

  return (
    <li className="flex flex-col gap-2 py-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <ProjectName name={p.name} code={p.code} />
          <p className="mt-1 text-sm text-ink-secondary tabular-nums">
            {t.rich("funding.remaining", { remaining: formatMoney(p.remaining, CURRENCY, locale), budget: formatMoney(p.budget, CURRENCY, locale),
              strong: (value: import("react").ReactNode) => <strong className="font-semibold text-foreground">{value}</strong> })}
          </p>
        </div>
        {p.handling ? (
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-sm text-ink-secondary wrap-anywhere">
              {t(HANDLING[p.handling])}
              {p.handling === "MOVE_TO_BUCKET" && p.targetBucketCode && (
                <> {t("funding.movedTo", { bucket: target ? target.code + " · " + target.name : p.targetBucketCode })}</>
              )}
            </span>
            <StatusBadge label={t("funding.done")} tone="success" />
          </div>
        ) : (
          <div className="flex w-full min-w-0 flex-wrap items-center gap-2 sm:w-auto">
            <Select value={handling} onValueChange={v => { setHandling(v as RemainingBudgetHandling); setMessage(null); }} disabled={!onConfirm}>
              <SelectTrigger id={ids.handling} className="w-full bg-card data-[size=default]:h-10 sm:w-60" aria-label={t("funding.handlingLabel")}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {HANDLING_OPTIONS.map((h) => (
                  <SelectItem key={h} value={h}>
                    {t(HANDLING[h])}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {handling === "MOVE_TO_BUCKET" && (
              <Select value={bucket ?? undefined} onValueChange={v => { setBucket(v); setMessage(null); }} disabled={!onConfirm}>
                <SelectTrigger id={ids.bucket} className="w-full bg-card data-[size=default]:h-10 sm:w-56" aria-label={t("funding.bucketTarget")}>
                  <SelectValue placeholder={t("funding.chooseBucket")} />
                </SelectTrigger>
                <SelectContent>
                  {buckets.map((b) => (
                    <SelectItem key={b.code} value={b.code}>
                      {b.code} · {b.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
            <Button className="h-10 w-full sm:w-auto" onClick={confirm} disabled={!onConfirm}>
              {t("funding.confirm")}
            </Button>
          </div>
        )}
      </div>
      {message && (
        <p role="status" className={message.ok ? "text-caption text-success" : "text-caption text-danger"}>
          {message.text}
        </p>
      )}
    </li>
  );
}
