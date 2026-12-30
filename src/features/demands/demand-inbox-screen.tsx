"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useNow, useTranslations } from "next-intl";
import { Button, Select } from "@mantine/core";
import { Plus } from "lucide-react";
import { NoAccess } from "@/components/no-access";
import type { DataTableColumn } from "@/components/shared/data-table/data-table";
import { InboxTable } from "@/components/shared/data-table/inbox-table";
import { RowOpener } from "@/components/shared/data-table/row-actions";
import { StatusBadge } from "@/components/shared/display/status-badge";
import { EmptyState } from "@/components/shared/feedback/empty-state";
import { PageSkeleton } from "@/components/shared/feedback/page-skeleton";
import { FilterBar } from "@/components/shared/filters/filter-bar";
import { useMe } from "@/lib/me";
import { can } from "@/lib/permissions";
import { useCases } from "@/features/business-cases/use-cases";
import { caseUrl, type SavedDraft } from "@/features/business-cases/model";
import { attentionRows, nextStep } from "./next-step";
import { NextStepText } from "./next-step-text";
import { statusTone } from "./status-tone";
import {
  inboxAction, inboxPage, latestRows, statusOptions, statusFilter,
  type Demand, type Filter, type InboxRow,
} from "./model";
import { ViewToggle } from "@/components/shared/filters/view-toggle";
import { NewsDot } from "@/components/shared/display/news-dot";
import { useNews } from "@/hooks/use-news";

const rowsPerPage = 10;
const attention = "Attention";
const attentionKey = "/demands|" + attention;
type View = typeof attention | Filter;

export function DemandInboxScreen({ initialRows }: { initialRows: Demand[] | null }) {
  const { data: me } = useMe();
  const t = useTranslations("demands");
  const { rows, drafts } = useCases(initialRows);
  if (!can(me, "demand.read")) return <NoAccess />;
  if (!initialRows) return <EmptyState title={t("unavailable")} />;
  if (!rows) return <PageSkeleton />;
  return <Inbox key={me?.user.id} initialRows={rows} drafts={drafts} canCreate={can(me, "demand.create")} />;
}

function Inbox({ initialRows, drafts, canCreate }: { initialRows: Demand[]; drafts?: SavedDraft[]; canCreate: boolean }) {
  const t = useTranslations("demands");
  const params = useSearchParams();
  const query = params.get("q") ?? "";
  const status: View = params.get("status") === attention ? attention : statusFilter(params.get("status"));
  const picked: Filter = status === attention ? "All" : status;
  const now = useNow({ updateInterval: 60_000 }).getTime();
  const byCode = new Map(drafts?.map(draft => [draft.code, draft]));
  const all = latestRows(initialRows);
  const urgent = attentionRows(all, byCode, now);
  const listed = status === attention ? urgent : [...urgent, ...all.filter(row => !urgent.includes(row))];
  const { rows, total, page } = inboxPage(listed, query, status === attention ? "All" : status, Number(params.get("page")), rowsPerPage);

  const news = useNews([{ key: attentionKey, count: urgent.length, viewing: status === attention }]);

  function update(search: string, filter: View, nextPage = 1) {
    const url = new URL(window.location.href);
    if (search) url.searchParams.set("q", search);
    else url.searchParams.delete("q");
    if (filter !== "All") url.searchParams.set("status", filter);
    else url.searchParams.delete("status");
    if (nextPage > 1) url.searchParams.set("page", String(nextPage));
    else url.searchParams.delete("page");
    window.history.replaceState(null, "", url);
  }

  const rowStep = (row: InboxRow) => nextStep(row, byCode.get(row.code), now);
  const rowUrl = (row: InboxRow) => caseUrl(params, row.code, inboxAction(row.status, canCreate) !== "edit" ? undefined
    : rowStep(row)?.kind === "ready" ? "review" : "intake");

  const columns: DataTableColumn<InboxRow>[] = [
    {
      id: "name", header: t("case"),
      className: "w-full",
      cell: (row) => <RowOpener href={rowUrl(row)}>{row.name}</RowOpener>,
    },
    { id: "code", header: t("code"), className: "whitespace-nowrap tabular-nums", cell: (row) => row.code },
    // A chosen status already says it for every row; "All" and "Needs action" mix several.
    ...(status === "All" || status === attention ? [{
      id: "status", header: t("status"), className: "whitespace-nowrap",
      cell: (row: InboxRow) => <StatusBadge label={t(row.status)} tone={statusTone[row.status]} />,
    }] : []),
    {
      id: "next", header: t("next.title"), className: "whitespace-nowrap empty:hidden @3xl:empty:table-cell",
      cell: (row) => {
        const step = rowStep(row);
        return step && <NextStepText step={step} />;
      },
    },
    {
      id: "owner", header: t("owner"), className: "whitespace-nowrap @max-3xl:grow @max-3xl:basis-1/2 @3xl:hidden @min-[60rem]:table-cell",
      cell: ({ owner }) => owner,
    },
  ];

  return (
    <div className="flex flex-col gap-4">
      <h1 className="sr-only">{t("cases")}</h1>
        <FilterBar
          search={query}
          searchPlaceholder={t("search")}
          onSearchChange={(value) => update(value, status)}
          hasActiveFilters={!!query || picked !== "All"}
          onReset={() => update("", status === attention ? attention : "All")}
          className="w-full [&_input]:bg-card"
        >
          <ViewToggle
            label={t("cases")}
            value={status === attention ? attention : "All"}
            options={[
              { value: "All", label: t("All") },
              { value: attention, label: <span className="flex items-center justify-center gap-2">{t(attention)}{news.has(attentionKey) && <NewsDot />}</span> },
            ]}
            onChange={(value) => update(query, value as View)}
          />
          <Select
            aria-label={t("status")}
            className="sm:w-48"
            data={statusOptions.map((value) => ({ value, label: t(value === "All" ? "allStatuses" : value) }))}
            value={picked}
            onChange={(value) => value && update(query, value as Filter)}
          />
          {canCreate && (
            <Button
              component={Link}
              href={caseUrl(params, undefined, "intake")}
              className="order-last max-sm:w-full sm:ml-auto"
              size="md"
              leftSection={<Plus aria-hidden />}
            >{t("create")}</Button>
          )}
        </FilterBar>
        <InboxTable
          title={t("cases")}
          columns={columns}
          rows={rows}
          getRowId={(row) => row.code}
          empty={<EmptyState variant={query || status !== "All" ? "no-results" : "no-data"} />}
          page={page}
          pageSize={rowsPerPage}
          total={total}
          onPageChange={(next) => update(query, status, next)}
        />
    </div>
  );
}
