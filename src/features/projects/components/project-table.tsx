"use client";

import { useState, type ReactNode } from "react";
import { Select, Table, UnstyledButton } from "@mantine/core";
import { ArrowDown, ArrowUp, ChevronRight, ChevronsDownUp, ChevronsUpDown } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { Pagination } from "@/components/shared/data-table/pagination";
import { getPageCount } from "@/components/shared/data-table/pagination-range";
import { TableFrame } from "@/components/shared/data-table/table-frame";
import { FlaggedDate } from "@/components/shared/display/flagged-date";
import { HealthBadge, HealthCount } from "@/components/shared/display/health-badge";
import { StatusBadge } from "@/components/shared/display/status-badge";
import { EmptyState } from "@/components/shared/feedback/empty-state";
import { InboxFilters } from "@/components/shared/filters/filter-bar";
import { ViewToggle } from "@/components/shared/filters/view-toggle";
import { IconAction } from "@/components/shared/interaction/icon-action";
import { EMPTY_VALUE, formatDate, formatMoney, formatPercent } from "@/lib/formatters";
import { needsActionFirst, type HealthCause } from "@/lib/health";
import { noOrphan } from "@/lib/no-orphan";
import { cn } from "@/lib/utils";
import { lifecycleFilters, matchesLifecycle, matchesSearch, type GroupBy, type LifecycleFilter, type ProjectRow } from "../model";
import { milestoneTone } from "../tones";
import { ProjectName } from "./project-name";

const PAGE_SIZE = 10;
// "All" leads every filter; Classic reads the shared list in its own order.
const lifecycleOptions: LifecycleFilter[] = ["ALL", ...lifecycleFilters.filter((f) => f !== "ALL")];

export interface ProjectTableRow
  extends Pick<ProjectRow, "code" | "name" | "portfolio" | "deliveryModel" | "lifecycle" | "phase" | "health" | "nextMilestone" | "allMilestonesAchieved" | "lateMilestones" | "openRisks" | "highRisks" | "spentRatio" | "spendSignal"> {
  budget: number;
  healthCauses?: HealthCause[];
}

interface ProjectTableProps {
  title: string;
  rows: ProjectTableRow[];
  // Offer a switch when there is more than one way to group.
  groupings?: readonly GroupBy[];
  // Search text to start with, across every lifecycle.
  focus?: string | null;
  // Last column; leave out when the user can do nothing on a row.
  action?: (row: ProjectTableRow) => ReactNode;
  // The last column holds a button with words instead of an icon.
  wideAction?: boolean;
}

// The list of projects on the project and the portfolio screens: same columns, same order, needs-action rows first.
export function ProjectTable({ title, rows, groupings = ["portfolio"], focus = null, action, wideAction = false }: ProjectTableProps) {
  const t = useTranslations("projects.overview");
  const locale = useLocale();
  const [groupBy, setGroupBy] = useState<GroupBy>(groupings[0]);
  const [search, setSearch] = useState(focus ?? "");
  const [lifecycle, setLifecycle] = useState<LifecycleFilter>(focus ? "ALL" : "ACTIVE");
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set());
  const [page, setPage] = useState(1);

  const byKey = new Map<string, ProjectTableRow[]>();
  for (const row of rows) {
    if (!matchesLifecycle(row, lifecycle) || !matchesSearch(row, search)) continue;
    byKey.set(row[groupBy], [...(byKey.get(row[groupBy]) ?? []), row]);
  }
  const groups = needsActionFirst([...byKey].sort(([a], [b]) => a.localeCompare(b)).map(([key, list]) => ({ key, rows: list })));
  const allCollapsed = groups.length > 0 && groups.every((g) => collapsed.has(g.key));
  // Pages count projects; a group that continues repeats its heading on the next page.
  const listed = groups.flatMap((g) => g.rows);
  const current = Math.min(page, getPageCount(listed.length, PAGE_SIZE));
  const visible = new Set(listed.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE).map((r) => r.code));

  // A new result set starts at page 1 with every group open.
  function change(apply: () => void) {
    apply();
    setCollapsed(new Set());
    setPage(1);
  }
  const toggle = (key: string) =>
    setCollapsed((prev) => {
      const next = new Set(prev);
      if (!next.delete(key)) next.add(key);
      return next;
    });

  // Fixed widths: folding a group must not move the columns.
  const headers: { label: string; width: string; right?: boolean; hidden?: boolean }[] = [
    { label: t("colProject"), width: "" },
    { label: t("colHealth"), width: "@4xl:w-[22.6%]" },
    { label: t("colMilestone"), width: wideAction ? "@4xl:w-[13%]" : "@4xl:w-[13.6%]" },
    { label: t("colDue"), width: "@4xl:w-[10.4%]" },
    { label: t("colRisks"), width: "@4xl:w-[5.7%]" },
    { label: t("colPhase"), width: wideAction ? "@4xl:w-[7.4%]" : "@4xl:w-[11.1%]" },
    { label: t("colBudget"), width: "@4xl:w-[10%]", right: true },
    { label: t("colSpend"), width: "@4xl:w-[6.6%]", right: true },
    ...(action ? [{ label: t("colAction"), width: wideAction ? "@4xl:w-[9.6%]" : "@4xl:w-[4.5%]", hidden: true }] : []),
  ];

  return (
    <section className="flex flex-col gap-4" aria-label={title}>
      <InboxFilters search={search} onSearchChange={(value) => change(() => setSearch(value))} searchPlaceholder={t("search")}>
        {/* On a phone the fold button shares the last row instead of filling one. */}
        <div className="grid grid-cols-[1fr_auto] items-center gap-2 sm:flex sm:gap-3">
          <Select
            aria-label={t("lifecycleLabel")}
            className={cn("sm:w-48", groupings.length > 1 && "max-sm:col-span-2")}
            data={lifecycleOptions.map((f) => ({ value: f, label: t(`lifecycleFilter.${f}`) }))}
            value={lifecycle}
            onChange={(v) => v && change(() => setLifecycle(v as LifecycleFilter))}
          />
          {groupings.length > 1 && (
            <ViewToggle
              label={title}
              value={groupBy}
              options={groupings.map((g) => ({ value: g, label: t(g === "portfolio" ? "groupByPortfolio" : "groupByModel") }))}
              onChange={(g) => change(() => setGroupBy(g))}
            />
          )}
          <IconAction
            variant="default"
            className="size-control"
            label={t(allCollapsed ? "expandAll" : "collapseAll")}
            disabled={groups.length === 0}
            onClick={() => setCollapsed(allCollapsed ? new Set() : new Set(groups.map((g) => g.key)))}
          >
            {allCollapsed ? <ChevronsUpDown aria-hidden /> : <ChevronsDownUp aria-hidden />}
          </IconAction>
        </div>
      </InboxFilters>
      <div className="@container min-w-0">
        {groups.length === 0 ? (
          <EmptyState variant="no-results" title={t("projectsEmpty")} />
        ) : (
          <TableFrame className="overflow-hidden border-b @4xl:min-w-[66rem] @4xl:table-fixed @max-4xl:block @max-4xl:[&_tbody]:block @max-4xl:[&_tr]:h-auto @max-4xl:[--cell-hover:transparent] @max-4xl:[&_tbody_tr]:rounded-lg @max-4xl:[&_tbody_tr:hover]:bg-row-hover [&_tr>*]:px-2 @4xl:@max-[68rem]:[&_tr>*]:px-1.5 @4xl:[&_tr>*:first-child]:pl-3">
            <caption className="sr-only">{title}</caption>
            <Table.Thead className="@max-4xl:sr-only [&_th]:text-muted-foreground">
              <Table.Tr className="border-0">
                {headers.map(({ label, width, right, hidden }) => (
                  <Table.Th key={label} className={cn("whitespace-nowrap", width, right && "text-right", hidden && "relative")}>
                    {hidden ? <span className="sr-only">{label}</span> : label}
                  </Table.Th>
                ))}
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {groups.filter((g) => g.rows.some((r) => visible.has(r.code))).map((g) => {
                const open = !collapsed.has(g.key);
                const late = g.rows.reduce((sum, r) => sum + r.lateMilestones, 0);
                return [
                  <Table.Tr key={`group-${g.key}`} className="bg-muted @max-4xl:flex @max-4xl:flex-wrap @max-4xl:items-center">
                    <Table.Td className="@max-4xl:w-full">
                      <UnstyledButton
                        data-card-action
                        aria-expanded={open}
                        aria-label={`${t(open ? "collapseGroup" : "expandGroup")}: ${g.key}`}
                        onClick={() => toggle(g.key)}
                        className="flex w-full items-center gap-2 rounded-sm py-1 text-foreground"
                      >
                        <ChevronRight data-chevron className={cn("size-4 shrink-0 text-muted-foreground", open && "rotate-90")} aria-hidden />
                        <span className="font-semibold">{g.key}</span>
                      </UnstyledButton>
                    </Table.Td>
                    <Table.Td className="@max-4xl:empty:hidden"><HealthCount rows={g.rows} /></Table.Td>
                    <Table.Td colSpan={2} className="@max-4xl:empty:hidden">
                      {late > 0 && <span className="whitespace-nowrap text-danger">{t("groupLate", { count: late })}</span>}
                    </Table.Td>
                    <Table.Td colSpan={2} className="@max-4xl:hidden" />
                    <Table.Td className="font-semibold whitespace-nowrap tabular-nums @4xl:text-right">
                      <span className="mr-1 text-caption font-normal text-ink-secondary @4xl:hidden">{t("colBudget")}</span>
                      {formatMoney(g.rows.reduce((sum, r) => sum + r.budget, 0), "EUR", locale)}
                    </Table.Td>
                    <Table.Td colSpan={action ? 2 : 1} className="@max-4xl:hidden" />
                  </Table.Tr>,
                  ...(open ? g.rows.filter((r) => visible.has(r.code)).map((r) => <Row key={r.code} row={r} action={action} />) : []),
                ];
              })}
            </Table.Tbody>
          </TableFrame>
        )}
        {listed.length > PAGE_SIZE && <Pagination className="pb-0" page={current} pageSize={PAGE_SIZE} total={listed.length} onPageChange={setPage} />}
      </div>
    </section>
  );
}

function Row({ row: r, action }: { row: ProjectTableRow; action?: ProjectTableProps["action"] }) {
  const t = useTranslations("projects");
  const locale = useLocale();
  const label = (key: "colHealth" | "colMilestone" | "colDue" | "colRisks" | "colPhase" | "colBudget" | "colSpend") => (
    <span className="mb-1 block text-caption text-muted-foreground @4xl:hidden">{t(`overview.${key}`)}</span>
  );

  return (
    <Table.Tr data-fold className="@max-4xl:grid @max-4xl:grid-cols-2 @max-4xl:items-start @max-4xl:py-2 @md:@max-4xl:grid-cols-4">
      <Table.Td className="whitespace-normal @max-4xl:col-span-full">
        <ProjectName code={r.code} name={r.name} />
      </Table.Td>
      <Table.Td className="@max-4xl:col-span-2">
        {label("colHealth")}
        <HealthBadge health={r.health} causes={r.healthCauses} />
      </Table.Td>
      <Table.Td className="whitespace-normal @max-4xl:col-span-2">
        {label("colMilestone")}
        {r.nextMilestone ? noOrphan(r.nextMilestone.name) : <span className="text-muted-foreground">{noOrphan(t(r.allMilestonesAchieved ? "overview.allAchieved" : "overview.noMilestone"))}</span>}
      </Table.Td>
      <Table.Td>
        {label("colDue")}
        {r.nextMilestone ? (
          <FlaggedDate compact date={formatDate(r.nextMilestone.date, locale)} status={t(`milestoneStatus.${r.nextMilestone.status}`)} tone={milestoneTone[r.nextMilestone.status]} />
        ) : EMPTY_VALUE}
      </Table.Td>
      <Table.Td className="whitespace-nowrap tabular-nums">
        {label("colRisks")}
        {r.openRisks === 0 ? EMPTY_VALUE
          : r.highRisks > 0 ? <StatusBadge tone="danger" label={t("overview.risksHigh", { count: r.highRisks })} />
          : t("overview.risksOpen", { count: r.openRisks })}
      </Table.Td>
      <Table.Td className="whitespace-nowrap">
        {label("colPhase")}
        {t(`phase.${r.phase}`)}
      </Table.Td>
      <Table.Td className="whitespace-nowrap tabular-nums @4xl:text-right">
        {label("colBudget")}
        {formatMoney(r.budget, "EUR", locale)}
      </Table.Td>
      <Table.Td className="tabular-nums @4xl:text-right">
        {label("colSpend")}
        <span className={cn("inline-flex items-center gap-1", r.spendSignal === "AHEAD" ? "text-danger" : r.spendSignal === "BEHIND" && "text-warning")}>
          {r.spendSignal === "AHEAD" ? <ArrowUp className="size-3.5" aria-hidden /> : r.spendSignal === "BEHIND" ? <ArrowDown className="size-3.5" aria-hidden /> : null}
          {formatPercent(r.spentRatio, "ratio", locale, 0)}
          {r.spendSignal && <span className="sr-only">{t(`overview.alert.SPEND_${r.spendSignal}`)}</span>}
        </span>
      </Table.Td>
      {action && <Table.Td className="@max-4xl:col-span-full @max-4xl:py-0 @max-4xl:empty:hidden">{action(r)}</Table.Td>}
    </Table.Tr>
  );
}
