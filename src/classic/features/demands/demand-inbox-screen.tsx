"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useNow, useTranslations } from "@/classic/i18n";
import { ChevronDown, Eye, ListChecks, Pencil, Plus } from "lucide-react";
import { NoAccess } from "@/classic/components/no-access";
import type { DataTableColumn } from "@/classic/components/shared/data-table/data-table";
import { InboxTable, TableAction } from "@/classic/components/shared/data-table/inbox-table";
import { BusinessCaseOwner } from "./business-case-owner";
import { statusTone } from "@/features/demands/status-tone";
import { StatusBadge } from "@/classic/components/shared/display/status-badge";
import { EmptyState } from "@/classic/components/shared/feedback/empty-state";
import { InboxFilters } from "@/classic/components/shared/filters/filter-bar";
import { Button } from "@/classic/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/classic/components/ui/dropdown-menu";
import { useMe } from "@/lib/me";
import { can } from "@/lib/permissions";
import { useCases } from "@/features/business-cases/use-cases";
import { pendingReviewTask } from "@/features/approvals/review-queue";
import { reviewTiming } from "@/features/approvals/review-state";
import { caseUrl, type SavedDraft } from "@/features/business-cases/model";
import { DemandSummary } from "./demand-summary";
import {
  inboxAction, inboxPage, latestRows, pageSize, statusOptions, statusFilter,
  type Demand, type Filter, type InboxRow,
} from "@/features/demands/model";

const actionIcons = { edit: Pencil, track: ListChecks, view: Eye };
const timingColors = { muted: "text-muted-foreground", warning: "text-warning", danger: "text-danger" };

export function DemandInboxScreen({ initialRows }: { initialRows: Demand[] | null }) {
  const { data: me } = useMe();
  const t = useTranslations("demands");
  const { rows, drafts } = useCases(initialRows);
  if (!can(me, "demand.read")) return <NoAccess />;
  if (!initialRows) return <EmptyState title={t("unavailable")} />;
  if (!rows) return <div role="status">{t("cases")}…</div>;
  return <Inbox key={me?.user.id} initialRows={rows} drafts={drafts} canCreate={can(me, "demand.create")} />;
}

function Inbox({ initialRows, drafts, canCreate }: { initialRows: Demand[]; drafts?: SavedDraft[]; canCreate: boolean }) {
  const t = useTranslations("demands");
  const params = useSearchParams();
  const query = params.get("q") ?? "";
  const status = statusFilter(params.get("status"));
  const router = useRouter();
  const now = useNow({ updateInterval: 60_000 }).getTime();
  const byCode = new Map(drafts?.map(draft => [draft.code, draft]));
  const all = latestRows(initialRows);
  const { rows, total, page } = inboxPage(all, query, status, Number(params.get("page")));

  function update(search: string, filter: Filter, nextPage = 1) {
    const url = new URL(window.location.href);
    if (search) url.searchParams.set("q", search);
    else url.searchParams.delete("q");
    if (filter !== "All") url.searchParams.set("status", filter);
    else url.searchParams.delete("status");
    if (nextPage > 1) url.searchParams.set("page", String(nextPage));
    else url.searchParams.delete("page");
    window.history.replaceState(null, "", url);
  }

  const columns: DataTableColumn<InboxRow>[] = [
    {
      id: "name", header: t("case"),
      className: "w-full font-semibold wrap-anywhere @3xl:w-[28%] @min-[56rem]:w-[32%] @min-[72rem]:w-[41%]",
      cell: (row) => <span title={row.code}>{row.name}</span>,
    },
    {
      id: "owner", header: t("owner"),
      cell: ({ owner }) => <BusinessCaseOwner name={owner} />,
    },
    {
      id: "portfolio", header: t("portfolio"), className: "xl:whitespace-nowrap",
      cell: (row) => <>{row.portfolio}<span className="block text-caption text-muted-foreground">{row.currency}</span></>,
    },
    {
      id: "version", header: t("version"), className: "whitespace-nowrap",
      cell: (row) => t("revision", { number: row.revision }),
    },
    {
      id: "status", header: t("status"),
      cell: row => {
        const task = pendingReviewTask(row, byCode.get(row.code));
        const timing = task && reviewTiming(task, now);
        return (
          <div className="flex flex-col items-start gap-1">
            <StatusBadge className="min-w-24 justify-center py-0.5" label={t(row.status)} tone={statusTone[row.status]} />
            {task && timing && (
              <span className={`text-caption ${timingColors[timing.tone]}`}>
                {t(`stage.${task.stage}`)} · {t("waitingDays", { days: timing.waitingDays })}
                {timing.tone !== "muted" && <span className="sr-only"> · {t(timing.tone)}</span>}
              </span>
            )}
          </div>
        );
      },
    },
    {
      id: "action", header: t("operation"), align: "center", className: "w-px @max-3xl:ml-auto @max-3xl:w-auto",
      cell: row => {
        const action = inboxAction(row.status, canCreate);
        const Icon = actionIcons[action];
        const label = t(action);
        return (
          <TableAction
            label={label}
            context={row.name + " · " + row.code}
            onClick={() => router.push(caseUrl(params, row.code, action === "edit" ? "intake" : undefined))}
          >
            <Icon aria-hidden className="size-4" />
          </TableAction>
        );
      },
    },
  ];

  return (
    <div className="flex flex-col gap-5 lg:gap-6">
      <h1 className="sr-only">{t("cases")}</h1>
      <DemandSummary rows={all} now={now} status={status} onSelect={(value) => update(query, value)} />
      <InboxFilters
        search={query}
        searchPlaceholder={t("search")}
        onSearchChange={(value) => update(value, status)}
      >
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" className="group h-control flex-1 justify-between bg-card px-3 shadow-none sm:w-40 sm:flex-none">
              <span className="sr-only">{t("status")}</span>
              {t(status)}
              <ChevronDown aria-hidden className="size-4 group-data-[state=open]:rotate-180" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="min-w-48 rounded-xl p-1.5">
            <DropdownMenuRadioGroup value={status} onValueChange={(value) => update(query, statusFilter(value))}>
              {statusOptions.map((value) => (
                <DropdownMenuRadioItem key={value} value={value} className="min-h-9 cursor-pointer pl-3 data-[state=checked]:bg-accent data-[state=checked]:text-primary">
                  {t(value)}
                </DropdownMenuRadioItem>
              ))}
            </DropdownMenuRadioGroup>
          </DropdownMenuContent>
        </DropdownMenu>
        {canCreate && (
          <Button className="h-control px-4 sm:order-last" onClick={() => router.push(caseUrl(params, undefined, "intake"))}>
            <Plus aria-hidden /> {t("create")}
          </Button>
        )}
      </InboxFilters>
      <InboxTable
        title={t("cases")}
        columns={columns}
        rows={rows}
        getRowId={(row) => row.code}
        empty={<EmptyState variant={query || status !== "All" ? "no-results" : "no-data"} />}
        page={page}
        pageSize={pageSize}
        total={total}
        totalLabel={t("count", { total })}
        onPageChange={(next) => update(query, status, next)}
      />
    </div>
  );
}
