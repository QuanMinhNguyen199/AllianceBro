"use client";

import { useSearchParams } from "next/navigation";
import { useFormatter, useNow, useTranslations } from "@/classic/i18n";
import { CircleCheck, Clock3, ClipboardCheck, Eye } from "lucide-react";
import { HeaderTabs } from "@/classic/components/header-tabs";
import type { DataTableColumn } from "@/classic/components/shared/data-table/data-table";
import { InboxTable, TableAction } from "@/classic/components/shared/data-table/inbox-table";
import { StatusBadge } from "@/classic/components/shared/display/status-badge";
import { EmptyState } from "@/classic/components/shared/feedback/empty-state";
import { InboxFilters } from "@/classic/components/shared/filters/filter-bar";
import { BusinessCaseOwner } from "@/classic/features/demands/business-case-owner";
import { gates, requestKey, reviewDate, type Gate, type ReviewRequest } from "@/features/approvals/review-queue";
export { requestKey, type ReviewRequest } from "@/features/approvals/review-queue";

interface QueueProps {
  gate: Gate;
  waiting: ReviewRequest[];
  reviewed: ReviewRequest[];
  open: (item: ReviewRequest) => void;
  message: string;
}

const pageSize = 10;
const gateDate = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Ho_Chi_Minh", day: "2-digit", month: "2-digit", year: "numeric" });
const normalize = (value: string) => value.trim().toLowerCase().normalize("NFD").replace(/\p{M}/gu, "").replaceAll("đ", "d");

const tones = {
  pendingStatus: "warning",
  overdue: "danger",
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
  const formatDate = (value: number) => gate === "architecture"
    ? fmt.dateTime(value, { day: "2-digit", month: "2-digit", year: "numeric" })
    : gateDate.format(value);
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
      cell: (item) => (
        <button type="button" className="block cursor-pointer text-left wrap-anywhere hover:text-primary" onClick={() => open(item)}>
          <span className="block font-semibold">{item.form.name}</span>
          <span className="text-sm text-muted-foreground">{item.code}</span>
        </button>
      ),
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
    {
      id: "date", sortable: true, header: t(history ? "date" : "due"), className: "whitespace-nowrap",
      cell: (item) => <span className={overdue(item) ? "text-danger" : undefined}>{formatDate(date(item))}</span>,
    },
    {
      id: "status", header: d("status"),
      cell: (item) => {
        const status = overdue(item) ? "overdue" : item[gates[gate].field]?.result ?? "pendingStatus";
        return <StatusBadge className="min-w-24 justify-center py-0.5" tone={tones[status]} label={t(status)} />;
      },
    },
    {
      id: "open", header: d("operation"), align: "center", className: "w-px @max-3xl:ml-auto @max-3xl:w-auto",
      cell: (item) => (
        <TableAction
          label={history ? d("view") : t("review")}
          context={item.form.name + " · " + item.code + " · " + t("roundLabel", { number: item.round ?? 1 })}
          onClick={() => open(item)}
        >
          {history ? <Eye aria-hidden /> : <ClipboardCheck aria-hidden />}
        </TableAction>
      ),
    },
  ];

  return (
    <HeaderTabs
      label={title}
      value={history ? "history" : "pending"}
      onChange={(value) => update("history", value === "history" ? "1" : "")}
      tabs={[
        { value: "pending", label: t("pending"), icon: Clock3, count: waiting.length },
        { value: "history", label: t("history"), icon: CircleCheck, count: reviewed.length },
      ]}
    >
      <h1 className="sr-only">{title}</h1>
      <InboxFilters search={query} searchPlaceholder={t("search")} onSearchChange={(value) => update("q", value)} />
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
        totalLabel={t("reviewCount", { total: items.length })}
        onPageChange={(next) => update("page", String(next))}
      />
    </HeaderTabs>
  );
}
