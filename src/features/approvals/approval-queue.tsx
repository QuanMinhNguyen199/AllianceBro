"use client";

import { useSearchParams } from "next/navigation";
import { useFormatter, useNow, useTranslations } from "next-intl";
import { PageTabs } from "@/components/page-tabs";
import type { DataTableColumn } from "@/components/shared/data-table/data-table";
import { InboxTable } from "@/components/shared/data-table/inbox-table";
import { RowOpener } from "@/components/shared/data-table/row-actions";
import { FlaggedDate } from "@/components/shared/display/flagged-date";
import { StatusBadge } from "@/components/shared/display/status-badge";
import { EmptyState } from "@/components/shared/feedback/empty-state";
import { InboxFilters } from "@/components/shared/filters/filter-bar";
import { BusinessCaseOwner } from "@/features/demands/business-case-owner";
import { gates, requestKey, reviewDate, type Gate, type ReviewRequest } from "./review-queue";
export { requestKey, type ReviewRequest } from "./review-queue";

interface QueueProps {
  gate: Gate;
  waiting: ReviewRequest[];
  reviewed: ReviewRequest[];
  open: (item: ReviewRequest) => void;
  message: string;
}

const pageSize = 10;
const normalize = (value: string) => value.trim().toLowerCase().normalize("NFD").replace(/\p{M}/gu, "").replaceAll("đ", "d");

const tones = {
  fit: "success",
  conditional: "info",
  return: "danger",
  approved: "success",
  approvedWithConditions: "info",
  returned: "danger",
  rejected: "danger",
} as const;

export function ApprovalQueue({ gate, waiting, reviewed, open, message }: QueueProps) {
  const now = useNow({ updateInterval: 60000 });
  const t = useTranslations("approvals");
  const d = useTranslations("demands");
  const nav = useTranslations("nav");
  const title = nav(gate === "finance" ? "financeReview" : gate);
  const fmt = useFormatter();
  const params = useSearchParams();
  const history = params.get("history") === "1";
  const desc = params.get("sort") === "desc";
  const query = params.get("q") ?? "";
  const needle = normalize(query);
  const date = (item: ReviewRequest) => reviewDate(gate, item, history);
  const overdue = (item: ReviewRequest) => gate !== "architecture" && !history && date(item) < now.getTime();
  const formatDate = (value: number) => fmt.dateTime(value, { day: "2-digit", month: "2-digit", year: "numeric" });
  const items = (history ? reviewed : waiting)
    .filter((item) => !needle || normalize(item.form.name).includes(needle) || normalize(item.code).includes(needle))
    .sort((a, b) => (desc ? -1 : 1) * (date(a) - date(b)));
  const page = Math.max(1, Math.min(Math.ceil(items.length / pageSize), Number.parseInt(params.get("page") ?? "1", 10) || 1));
  const rows = items.slice((page - 1) * pageSize, page * pageSize);
  const emptyTitle = history ? "emptyHistory" : gate === "architecture" ? "empty" : "ownerEmpty";

  function update(key: string, value: string) {
    const url = new URL(window.location.href);
    url.searchParams.delete("page");
    if (value) url.searchParams.set(key, value);
    else url.searchParams.delete(key);
    window.history.replaceState(null, "", url);
  }

  const columns: DataTableColumn<ReviewRequest>[] = [
    {
      id: "name", header: d("case"), className: "w-full @3xl:w-[26%] @min-[72rem]:w-[37%]",
      cell: (item) => <RowOpener onClick={() => open(item)}>{item.form.name}</RowOpener>,
    },
    { id: "code", header: d("code"), className: "whitespace-nowrap tabular-nums", cell: (item) => item.code },
    // Everything under "Awaiting decision" is waiting; only the outcome differs from row to row.
    ...(history ? [{
      id: "status", header: d("outcome"), className: "whitespace-nowrap",
      cell: (item: ReviewRequest) => {
        const result = item[gates[gate].field]?.result;
        return result && <StatusBadge tone={tones[result]} label={t(result)} />;
      },
    }] : []),
    {
      id: "date", sortable: true, header: t(history ? "date" : "due"), className: "whitespace-nowrap",
      cell: (item) => <FlaggedDate date={formatDate(date(item))} {...(overdue(item) ? { status: t("overdue"), tone: "danger" } : {})} />,
    },
    {
      id: "version", header: d("version"), className: "whitespace-nowrap",
      cell: (item) => d("revision", { number: item.revision }),
    },
    {
      id: "owner", header: t("owner"),
      cell: (item) => <BusinessCaseOwner name={item.form.owner} />,
    },
    {
      id: "round", header: t("round"), className: "whitespace-nowrap",
      cell: (item) => t("roundLabel", { number: item.round ?? 1 }),
    },
  ];

  return (
    <PageTabs
      actions={<InboxFilters className="grow" search={query} searchPlaceholder={t("search")} onSearchChange={(value) => update("q", value)} />}
      label={title}
      value={history ? "history" : "pending"}
      onChange={(value) => update("history", value === "history" ? "1" : "")}
      tabs={[
        { value: "pending", label: t("pending"), waiting: waiting.length },
        { value: "history", label: t("history") },
      ]}
    >
      <h1 className="sr-only">{title}</h1>
      {message && <p role="status" className="rounded-lg border border-success-border bg-success-subtle p-3 text-success">{message}</p>}
      <InboxTable
        title={d("cases")}
        columns={columns}
        sort={{ columnId: "date", direction: desc ? "desc" : "asc" }}
        onSortChange={(sort) => update("sort", sort?.direction === "desc" ? "desc" : "")}
        rows={rows}
        getRowId={requestKey}
        empty={<EmptyState variant={needle ? "no-results" : "no-data"} title={t(needle ? "noMatch" : emptyTitle)} />}
        page={page}
        pageSize={pageSize}
        total={items.length}
        onPageChange={(next) => update("page", String(next))}
      />
    </PageTabs>
  );
}
