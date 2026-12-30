"use client";

import { useState, type ReactNode } from "react";
import { ChevronDown, ChevronRight, ChevronsDownUp, ChevronsUpDown } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import type { DataTableColumn } from "@/components/shared/data-table/data-table";
import { Pagination } from "@/components/shared/data-table/pagination";
import { PageTabs } from "@/components/page-tabs";
import { DashboardTable } from "@/components/shared/data-table/dashboard-table";
import { getPageCount } from "@/components/shared/data-table/pagination-range";
import { StatusBadge, type StatusTone } from "@/components/shared/display/status-badge";
import { EmptyState } from "@/components/shared/feedback/empty-state";
import { InboxFilters } from "@/components/shared/filters/filter-bar";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { EMPTY_VALUE, formatDate, formatMoney, formatNumber, formatPercent } from "@/lib/formatters";
import { cn } from "@/lib/utils";
import {
  filterRegister,
  groupByPortfolio,
  indicatorKeys,
  isRunning,
  lifecycleFilters,
  type CaseStatus,
  type GovernanceCase,
  type LifecycleFilter,
  type MilestoneStatus,
  type PortfolioDashboard as PortfolioDashboardData,
  type PortfolioException,
  type PortfolioProject,
  type Rag,
} from "./dashboard-model";
import { PortfolioOverview } from "./components/portfolio-overview";
import { WhatIfDialog } from "./components/what-if-dialog";
import { proposalBlock, type ProposalInput } from "./what-if";
import { Section } from "@/components/shared/display/section";
import { RowAction } from "@/components/shared/data-table/inbox-table";
import { noOrphan } from "@/lib/no-orphan";

const PAGE_SIZE = 10;
const ATTENTION_SIZE = 5;
const RAG_TONE: Record<Rag, StatusTone> = { RED: "danger", AMBER: "warning", GREEN: "success" };
const MILESTONE_TONE: Record<MilestoneStatus, StatusTone> = { PLANNED: "neutral", AT_RISK: "warning", MISSED: "danger", OVERDUE: "danger", ACHIEVED: "success" };
const CASE_TONE: Record<CaseStatus, StatusTone> = { SUBMITTED: "warning", UNDER_REVIEW: "warning", DECIDED: "success", WITHDRAWN: "neutral" };
const SCORE_TONE: Record<number, StatusTone> = { 0: "success", 1: "warning", 2: "warning", 3: "danger" };

type Propose = (code: string, input: ProposalInput) => boolean;

interface PortfolioDashboardProps {
  data: PortfolioDashboardData;
  // shown only with portfolio.decide; returns false when nothing was saved
  onPropose?: Propose;
}

export function PortfolioDashboard({ data, onPropose }: PortfolioDashboardProps) {
  const t = useTranslations("portfolio.dashboard");
  const [message, setMessage] = useState<string | null>(null);
  const [tab, setTab] = useState("overview");
  const title = t("title");

  return (
    <PageTabs
      label={title}
      value={tab}
      onChange={(next) => {
        setTab(next);
        document.getElementById("main-content")?.scrollTo({ top: 0 });
      }}
      tabs={[
        { value: "overview", label: t("tab.overview") },
        { value: "register", label: t("tab.register") },
        { value: "financial", label: t("tab.financial") },
        { value: "delivery", label: t("tab.delivery") },
        { value: "benefits", label: t("tab.benefits") },
        { value: "exceptions", label: t("tab.exceptions"), waiting: data.exceptions.length },
        { value: "governance", label: t("tab.governance"), waiting: data.summary.governance.waiting },
      ]}
    >
      <h1 className="sr-only">{title}</h1>
      <div className="@container flex min-w-0 flex-col gap-4 lg:gap-5">
        {message && (
          <p role="status" className="rounded-lg border border-success-border bg-success-subtle px-4 py-3 text-body text-success">
            {message}
          </p>
        )}
        {tab === "overview" && <PortfolioOverview data={data} />}
        {tab === "register" && (
          <RegisterTab
            data={data}
            onPropose={
              onPropose &&
              ((code, input) => {
                if (!onPropose(code, input)) return false;
                setMessage(t("whatIf.sent", { code }));
                return true;
              })
            }
          />
        )}
        {tab === "financial" && <FinancialTab projects={data.projects} />}
        {tab === "delivery" && <DeliveryTab data={data} />}
        {tab === "benefits" && <BenefitsTab projects={data.projects} />}
        {tab === "exceptions" && <ExceptionsTab rows={data.exceptions} />}
        {tab === "governance" && <GovernanceTab rows={data.governance} />}
      </div>
    </PageTabs>
  );
}

const groupedTable = cn(
  "tabular-nums [&_th]:whitespace-nowrap [&_th:first-child]:bg-card",
  "[&_td]:py-3 [&_tr>*:first-child]:sticky [&_tr>*:first-child]:left-0 [&_tr>*:first-child]:z-10",
  "[&_tr>*:first-child]:w-[22%] [&_tr>*:first-child]:min-w-32 @lg:[&_tr>*:first-child]:min-w-52",
  "[&_td:first-child]:bg-card [&_td:first-child]:whitespace-normal [&_td:first-child]:wrap-anywhere",
  "[&_tr[data-group]>td]:bg-muted [&_tr:hover>td]:bg-row-hover",
);

function HealthBadge({ rag }: { rag: Rag | null }) {
  const t = useTranslations("portfolio.dashboard.rag");
  return rag ? <StatusBadge label={t(rag)} tone={RAG_TONE[rag]} /> : <StatusBadge label={t("NONE")} />;
}

function RegisterTab({ data, onPropose }: { data: PortfolioDashboardData; onPropose?: Propose }) {
  const t = useTranslations("portfolio.dashboard");
  const { projects } = data;
  const [whatIfCode, setWhatIfCode] = useState<string | null>(null);
  const whatIfProject = projects.find((p) => p.code === whatIfCode) ?? null;
  const portfolios = [...new Set(projects.map((p) => p.portfolio))].sort((a, b) => a.localeCompare(b));
  const locale = useLocale();
  const money = (v: number) => formatMoney(v, "EUR", locale);
  const [search, setSearch] = useState("");
  const [lifecycle, setLifecycle] = useState<LifecycleFilter>("ACTIVE");
  const [open, setOpen] = useState<Set<string> | null>(null);
  const [page, setPage] = useState(1);
  const groups = groupByPortfolio(filterRegister(projects, search, lifecycle));
  // Every portfolio starts open so the projects are visible at once.
  const all = new Set(groups.map((g) => g.portfolio));
  const expandedGroups = open ?? all;
  const allOpen = groups.length > 0 && groups.every((g) => expandedGroups.has(g.portfolio));
  const rows = groups.flatMap((g) => [
    { group: g },
    ...(expandedGroups.has(g.portfolio) ? g.rows.map((p) => ({ group: g, project: p })) : []),
  ]);
  const current = Math.min(page, getPageCount(rows.length, PAGE_SIZE));
  const toggle = (key: string) => {
    const next = new Set(expandedGroups);
    if (next.has(key)) next.delete(key);
    else next.add(key);
    setOpen(next);
  };
  const headers = [t("colProject"), t("colPhase"), t("colHealth"), t("colBudget"), t("colActual"), t("colSpent"), t("colMilestone"), t("colDue"), t("colRisks"), ...(onPropose ? [t("whatIf.colAction")] : [])];

  return (
    <>
      <InboxFilters
        className="sm:[&>div:first-child]:min-w-56"
        search={search}
        onSearchChange={(v) => {
          setSearch(v);
          setOpen(null);
          setPage(1);
        }}
        searchPlaceholder={t("search")}
      >
        <Select
          value={lifecycle}
          onValueChange={(v) => {
            setLifecycle(v as LifecycleFilter);
            setOpen(null);
            setPage(1);
          }}
        >
          <SelectTrigger className="w-full bg-card data-[size=default]:h-control sm:w-48" aria-label={t("lifecycleLabel")}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {lifecycleFilters.map((f) => (
              <SelectItem key={f} value={f}>
                {t(`lifecycleFilter.${f}`)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Button
          variant="outline"
          className="h-control"
          disabled={!groups.length}
          onClick={() => {
            setOpen(allOpen ? new Set() : all);
            setPage(1);
          }}
        >
          {allOpen ? <ChevronsDownUp aria-hidden /> : <ChevronsUpDown aria-hidden />}
          {t(allOpen ? "collapseAll" : "expandAll")}
        </Button>
      </InboxFilters>

      <div className="@container min-w-0">
        {groups.length === 0 ? (
          <EmptyState variant="no-results" title={t("registerEmpty")} />
        ) : (
          <div className="overflow-hidden border-b">
            <Table className={groupedTable}>
              <caption className="sr-only">{t("registerTitle")}</caption>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  {headers.map((h, i) => (
                    <TableHead key={h} className={cn("px-2", i >= 3 && i <= 5 && "text-right")}>
                      {h}
                    </TableHead>
                  ))}
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE).map((row) => {
                  if (!("project" in row) || !row.project) {
                    const g = row.group;
                    const expanded = expandedGroups.has(g.portfolio);
                    const Icon = expanded ? ChevronDown : ChevronRight;
                    return (
                      <TableRow key={`g-${g.portfolio}`} data-group="" className="h-table-row">
                        <TableCell className="px-2">
                          <button
                            type="button"
                            aria-expanded={expanded}
                            aria-label={`${t(expanded ? "collapseGroup" : "expandGroup")}: ${g.portfolio}`}
                            onClick={() => toggle(g.portfolio)}
                            className="inline-flex w-full cursor-pointer flex-wrap items-center gap-1.5 rounded-sm px-1 py-1 text-left whitespace-normal hover:text-primary outline-none focus-visible:ring-2 focus-visible:ring-ring"
                          >
                            <Icon className="size-4 shrink-0 text-primary" aria-hidden />
                            <span className="font-semibold">{g.portfolio}</span>
                          </button>
                        </TableCell>
                        <TableCell />
                        <TableCell className="px-2">
                          <HealthBadge rag={g.health} />
                        </TableCell>
                        <TableCell className="px-2 text-right font-medium tabular-nums">{money(g.budget)}</TableCell>
                        <TableCell className="px-2 text-right tabular-nums">{money(g.spent)}</TableCell>
                        <TableCell className="px-2 text-right tabular-nums">{formatPercent(g.budget ? g.spent / g.budget : 0, "ratio", locale, 0)}</TableCell>
                        <TableCell colSpan={2} className="px-2 text-sm text-danger">{g.lateMilestones > 0 ? t("lateCount", { count: g.lateMilestones }) : ""}</TableCell>
                        <TableCell />
                        {onPropose && <TableCell />}
                      </TableRow>
                    );
                  }
                  const p = row.project;
                  const ratio = p.budget ? p.spent / p.budget : 0;
                  return (
                    <TableRow key={p.code} className="h-table-row hover:bg-row-hover">
                      <TableCell className="px-3 @lg:pl-8 whitespace-normal">
                        <span className="font-medium">{noOrphan(`${p.code} · ${p.name}`)}</span>
                      </TableCell>
                      <TableCell className="px-2">{t(`phase.${p.phase}`)}</TableCell>
                      <TableCell className="px-2">
                        <HealthBadge rag={p.health} />
                      </TableCell>
                      <TableCell className="px-2 text-right tabular-nums">{money(p.budget)}</TableCell>
                      <TableCell className="px-2 text-right tabular-nums">{money(p.spent)}</TableCell>
                      <TableCell className="px-2 text-right tabular-nums">{formatPercent(ratio, "ratio", locale, 0)}</TableCell>
                      <TableCell className="min-w-36 px-2 whitespace-normal">
                        {p.nextMilestone ? noOrphan(p.nextMilestone.name) : <span className="text-ink-secondary">{t(p.allMilestonesAchieved ? "allAchieved" : "noMilestone")}</span>}
                      </TableCell>
                      <TableCell className="px-3">
                        {p.nextMilestone ? (
                          <span title={t(`milestoneStatus.${p.nextMilestone.status}`)}>
                            <StatusBadge label={formatDate(p.nextMilestone.date, locale)} tone={MILESTONE_TONE[p.nextMilestone.status]} />
                            <span className="sr-only">{t(`milestoneStatus.${p.nextMilestone.status}`)}</span>
                          </span>
                        ) : EMPTY_VALUE}
                      </TableCell>
                      <TableCell className="px-2">
                        {p.openRisks === 0 ? (
                          EMPTY_VALUE
                        ) : (
                          <StatusBadge tone={p.highRisks > 0 ? "danger" : "warning"} label={p.highRisks > 0 ? t("risksHigh", { count: p.highRisks }) : t("risksOpen", { count: p.openRisks })} />
                        )}
                      </TableCell>
                      {onPropose && (
                        <TableCell className="px-2">
                          {isRunning(p) && (
                            <RowAction label={t("whatIf.open")} context={p.code} onClick={() => setWhatIfCode(p.code)} />
                          )}
                        </TableCell>
                      )}
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        )}
        {rows.length > PAGE_SIZE && <Pagination className="py-0" page={current} pageSize={PAGE_SIZE} total={rows.length} onPageChange={setPage} />}
      </div>
      {onPropose && whatIfProject && (
        <WhatIfDialog
          key={whatIfProject.code}
          project={whatIfProject}
          portfolios={portfolios}
          block={proposalBlock(whatIfProject, data.governance)}
          onPropose={(input) => {
            if (!onPropose(whatIfProject.code, input)) return false;
            setWhatIfCode(null);
            return true;
          }}
          onClose={() => setWhatIfCode(null)}
        />
      )}
    </>
  );
}

function FinancialTab({ projects }: { projects: PortfolioProject[] }) {
  const t = useTranslations("portfolio.dashboard");
  const locale = useLocale();
  const money = (v: number) => formatMoney(v, "EUR", locale);
  const groups = groupByPortfolio(projects.filter(isRunning));
  const variance = (v: number) => <span className={v > 0 ? "text-danger" : "text-success"}>{`${v > 0 ? "+" : ""}${money(v)}`}</span>;
  const spentBar = (spent: number, budget: number, over: boolean) => (
    <div className="flex min-w-28 items-center gap-2">
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted" aria-hidden>
        <div className={cn("h-full", over ? "bg-danger" : "bg-primary")} style={{ width: `${Math.min(1, budget ? spent / budget : 0) * 100}%` }} />
      </div>
      <span className="text-caption tabular-nums">{formatPercent(budget ? spent / budget : 0, "ratio", locale, 0)}</span>
    </div>
  );
  const headers = [t("colProject"), t("colBudget"), t("colActual"), t("colSpent"), t("colForecast"), t("colVariance"), t("colRag")];

  return (
    <div className="@container min-w-0">
      <div className="overflow-hidden border-b">
        <Table className={groupedTable}>
          <caption className="sr-only">{t("financialTitle")}</caption>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              {headers.map((h, i) => (
                <TableHead key={h} className={cn("px-3", [1, 2, 4, 5].includes(i) && "text-right")}>
                  {h}
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {groups.flatMap((g) => [
              <TableRow key={`g-${g.portfolio}`} data-group="" className="font-semibold">
                <TableCell className="px-4">
                  {g.portfolio}
                </TableCell>
                <TableCell className="px-4 text-right tabular-nums">{money(g.budget)}</TableCell>
                <TableCell className="px-4 text-right tabular-nums">{money(g.spent)}</TableCell>
                <TableCell className="px-4">{spentBar(g.spent, g.budget, g.forecast > g.budget)}</TableCell>
                <TableCell className="px-4 text-right tabular-nums">{money(g.forecast)}</TableCell>
                <TableCell className="px-4 text-right tabular-nums">{variance(g.forecast - g.budget)}</TableCell>
                <TableCell className="px-4">
                  <HealthBadge rag={g.health} />
                </TableCell>
              </TableRow>,
              ...g.rows.map((p) => (
                <TableRow key={p.code} className="hover:bg-row-hover">
                  <TableCell className="px-3 @lg:pl-8">
                    {p.code} · {p.name}
                  </TableCell>
                  <TableCell className="px-4 text-right tabular-nums">{money(p.budget)}</TableCell>
                  <TableCell className="px-4 text-right tabular-nums">{money(p.spent)}</TableCell>
                  <TableCell className="px-4">{spentBar(p.spent, p.budget, p.forecast > p.budget)}</TableCell>
                  <TableCell className="px-4 text-right tabular-nums">{money(p.forecast)}</TableCell>
                  <TableCell className="px-4 text-right tabular-nums">{variance(p.forecast - p.budget)}</TableCell>
                  <TableCell className="px-4">
                    <HealthBadge rag={p.health} />
                  </TableCell>
                </TableRow>
              )),
            ])}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}

function DeliveryTab({ data }: { data: PortfolioDashboardData }) {
  const t = useTranslations("portfolio.dashboard");
  const locale = useLocale();
  const [page, setPage] = useState(1);
  const [mode, setMode] = useState<"R" | "M" | "H">("R");
  const attention = [...data.attention].sort((a, b) => a.order * 1000 + a.severity - (b.order * 1000 + b.severity));
  const maxSpend = Math.max(1, ...data.rollups.flatMap((r) => [r.budget, r.spent]));
  const maxRisks = Math.max(1, ...data.rollups.map((r) => r.openRisks));
  const compactMoney = (v: number) => formatMoney(v, "EUR", locale);

  return (
    <div className="flex min-w-0 flex-col gap-4 lg:gap-5">
      <Section title={t("attentionTitle")}>
        {attention.length === 0 ? (
          <EmptyState title={t("attentionEmpty")} />
        ) : (
          (
            <div>
              <ul className="divide-y">
                {attention.slice((page - 1) * ATTENTION_SIZE, page * ATTENTION_SIZE).map((a) => (
                  <li key={a.id} className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-1 py-2.5 text-sm @3xl:grid-cols-[5rem_14rem_1fr_6rem] @3xl:items-center">
                    <span className="font-semibold">{a.projectCode}</span>
                    <StatusBadge label={t(`alert.${a.kind}`)} tone={a.severity === 1 ? "danger" : "warning"} className="@max-3xl:order-first @max-3xl:col-span-2" />
                    <span className="wrap-anywhere @max-3xl:order-last @max-3xl:col-span-2">{a.message}</span>
                    <span className="text-right whitespace-nowrap tabular-nums text-muted-foreground">{a.when ? formatDate(a.when, locale) : ""}</span>
                  </li>
                ))}
              </ul>
              {attention.length > ATTENTION_SIZE && <Pagination page={page} pageSize={ATTENTION_SIZE} total={attention.length} onPageChange={setPage} />}
            </div>
          )
        )}
      </Section>

      <div className="grid gap-4 @4xl:grid-cols-2">
        <Section title={t("spendTitle")}>
          <ul className="flex flex-col gap-3">
            {data.rollups.map((r) => {
              const ahead = r.budget > 0 && (r.spent - r.plannedToDate) / r.budget > 0.1;
              return (
                <li key={r.portfolio} className="flex flex-col gap-1 text-caption">
                  <span className="flex justify-between gap-2">
                    <span className="font-medium">{r.portfolio}</span>
                    <span className="tabular-nums text-ink-secondary">
                      {t("spendLine", { spent: compactMoney(r.spent), budget: compactMoney(r.budget), ratio: formatPercent(r.budget ? r.spent / r.budget : 0, "ratio", locale, 0) })}
                    </span>
                  </span>
                  <div className="relative h-3 rounded-sm bg-muted">
                    <div className="absolute inset-y-0 left-0 rounded-sm bg-primary/20" style={{ width: `${(r.budget / maxSpend) * 100}%` }} />
                    <div className={cn("absolute inset-y-0 left-0 rounded-sm", ahead ? "bg-danger" : "bg-primary")} style={{ width: `${(r.spent / maxSpend) * 100}%` }} />
                    <span className="absolute -inset-y-0.5 border-l-2 border-foreground" style={{ left: `${(r.plannedToDate / maxSpend) * 100}%` }} title={t("plannedToDate")} />
                  </div>
                </li>
              );
            })}
          </ul>
          <ul className="flex flex-wrap gap-3 text-caption text-ink-secondary">
            <Legend className="bg-primary">{t("legendSpent")}</Legend>
            <Legend className="bg-danger">{t("legendAhead")}</Legend>
            <Legend className="bg-primary/20">{t("legendUnspent")}</Legend>
          </ul>
        </Section>
        <Section
          title={t("exposureTitle")}
          actions={
            <div role="group" aria-label={t("exposureTitle")} className="flex flex-wrap gap-1 rounded-lg bg-muted p-1">
              {(["R", "M", "H"] as const).map((m) => (
                <Button key={m} size="sm" variant="ghost" className="aria-pressed:bg-card aria-pressed:text-primary aria-pressed:shadow-sm" aria-pressed={mode === m} onClick={() => setMode(m)}>
                  {t(`exposureMode.${m}`)}
                </Button>
              ))}
            </div>
          }
        >
          {mode === "R" && (
            <>
              <ul className="flex flex-col gap-3">
                {data.rollups.map((r) => (
                  <li key={r.portfolio} className="flex flex-col gap-1 text-caption">
                    <span className="flex justify-between gap-2">
                      <span className="font-medium">{r.portfolio}</span>
                      <span className="text-ink-secondary">{t("risksLine", { open: r.openRisks, high: r.highRisks })}</span>
                    </span>
                    <div className="flex h-3 overflow-hidden rounded-sm bg-muted">
                      <span className="bg-danger" style={{ width: `${(r.highRisks / maxRisks) * 100}%` }} />
                      <span className="bg-primary/30" style={{ width: `${((r.openRisks - r.highRisks) / maxRisks) * 100}%` }} />
                    </div>
                  </li>
                ))}
              </ul>
              <ul className="flex flex-wrap gap-3 text-caption text-ink-secondary">
                <Legend className="bg-danger">{t("legendHighRisk")}</Legend>
                <Legend className="bg-primary/30">{t("legendOtherRisk")}</Legend>
              </ul>
            </>
          )}
          {mode === "M" && (
            <ul className="flex flex-col gap-2 text-body">
              {data.rollups.map((r) => (
                <li key={r.portfolio} className="flex justify-between gap-2">
                  <span className="font-medium">{r.portfolio}</span>
                  {r.lateProjects.length === 0 ? (
                    <span className="text-success">{t("noneLate")}</span>
                  ) : (
                    <span className="text-danger" title={r.lateProjects.join(", ")}>
                      {t("lateLine", { late: r.lateProjects.length, total: r.projects })}
                    </span>
                  )}
                </li>
              ))}
            </ul>
          )}
          {mode === "H" && (
            <div className="@container min-w-0">
              <Table>
                <caption className="sr-only">{t("exposureMode.H")}</caption>
                <TableHeader>
                  <TableRow className="hover:bg-transparent">
                    <TableHead className="px-2 text-caption">{t("colPortfolio")}</TableHead>
                    {indicatorKeys.map((k) => (
                      <TableHead key={k} className="px-2 text-caption">
                        {t(`indicator.${k}`)}
                      </TableHead>
                    ))}
                    <TableHead className="px-2 text-right text-caption">{t("colProjects")}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.rollups.map((r) => (
                    <TableRow key={r.portfolio} className="hover:bg-row-hover">
                      <TableCell className="px-2 font-medium">{r.portfolio}</TableCell>
                      {indicatorKeys.map((k) => (
                        <TableCell key={k} className="px-2">
                          <StatusBadge label={t(`score.${r.indicators[k]}` as "score.0")} tone={SCORE_TONE[r.indicators[k]] ?? "neutral"} />
                        </TableCell>
                      ))}
                      <TableCell className="px-2 text-right tabular-nums">{r.projects}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </Section>
      </div>

      <Section title={t("milestonesTitle")}>
        {data.milestones.length === 0 ? (
          <EmptyState title={t("milestonesEmpty")} />
        ) : (
          <ul className="flex flex-col divide-y divide-border">
            {[...data.milestones]
              .sort((a, b) => a.date.localeCompare(b.date))
              .slice(0, 7)
              .map((m) => (
                <li key={m.id} className="flex flex-wrap items-center justify-between gap-3 py-2 text-body">
                  <span className="min-w-0 flex-1 wrap-anywhere">{m.projectCode} · {m.name}</span>
                  <span title={t(`milestoneStatus.${m.status}`)}>
                    <StatusBadge label={formatDate(m.date, locale)} tone={MILESTONE_TONE[m.status]} className="tabular-nums" />
                    <span className="sr-only">{t(`milestoneStatus.${m.status}`)}</span>
                  </span>
                </li>
              ))}
          </ul>
        )}
      </Section>
    </div>
  );
}

function BenefitsTab({ projects }: { projects: PortfolioProject[] }) {
  const t = useTranslations("portfolio.dashboard");
  const locale = useLocale();
  const money = (v: number) => formatMoney(v, "EUR", locale);
  const columns: DataTableColumn<PortfolioProject>[] = [
    { id: "project", header: t("colProject"), cell: (p) => <span className="font-medium">{p.code} · {p.name}</span> },
    { id: "portfolio", header: t("colPortfolio"), cell: (p) => p.portfolio },
    { id: "benefits", header: t("colBenefits"), cell: (p) => (p.benefitsPerYear ? money(p.benefitsPerYear) : t("sharedBenefits")), align: "right" },
    { id: "forecast", header: t("colForecastCost"), cell: (p) => money(p.forecast), align: "right" },
    { id: "payback", header: t("colPayback"), cell: (p) => (p.benefitsPerYear ? formatNumber(p.forecast / p.benefitsPerYear, locale, 1) : EMPTY_VALUE), align: "right" },
    {
      id: "status",
      header: t("colStatus"),
      cell: (p) =>
        p.lifecycle === "STOPPED" ? (
          <span className="text-danger">{t("benefitStatus.STOPPED")}</span>
        ) : (
          t(p.lifecycle === "CLOSED" ? "benefitStatus.CLOSED" : "benefitStatus.RUNNING")
        ),
    },
  ];
  return (
    <div className="@container min-w-0">
      <DashboardTable
        caption={t("benefitsTableTitle")}
        columns={columns}
        rows={[...projects].sort((a, b) => a.portfolio.localeCompare(b.portfolio) || a.code.localeCompare(b.code))}
        getRowId={(p) => p.code}
        empty={<EmptyState />}
      />
    </div>
  );
}

function ExceptionsTab({ rows }: { rows: PortfolioException[] }) {
  const t = useTranslations("portfolio.dashboard");
  const columns: DataTableColumn<PortfolioException>[] = [
    { id: "severity", header: t("colSeverity"), cell: (e) => <StatusBadge label={t(e.critical ? "critical" : "watch")} tone={e.critical ? "danger" : "warning"} /> },
    { id: "kind", header: t("colException"), cell: (e) => t(`exception.${e.kind}`) },
    { id: "project", header: t("colProject"), cell: (e) => <span className="font-medium">{e.projectCode}</span> },
    { id: "detail", header: t("colDetail"), cell: (e) => e.detail },
    { id: "owner", header: t("colOwner"), cell: (e) => e.owner },
  ];
  return (
    <div className="@container min-w-0">
      <DashboardTable
        caption={t("exceptionsTitle")}
        columns={columns}
        rows={[...rows].sort((a, b) => Number(b.critical) - Number(a.critical))}
        getRowId={(e) => e.id}
        empty={<EmptyState title={t("exceptionsEmpty")} />}
      />
    </div>
  );
}

function GovernanceTab({ rows }: { rows: GovernanceCase[] }) {
  const t = useTranslations("portfolio.dashboard");
  const locale = useLocale();
  const columns: DataTableColumn<GovernanceCase>[] = [
    { id: "project", header: t("colProject"), cell: (g) => <span className="font-medium">{g.projectCode} · {g.projectName}</span> },
    { id: "submitted", header: t("colSubmitted"), cell: (g) => formatDate(g.submittedAt, locale) },
    { id: "type", header: t("colType"), cell: (g) => t(`caseType.${g.type}`) },
    { id: "by", header: t("colDecisionBy"), cell: (g) => t(g.type === "BUDGET_CHANGE" || g.type === "CLOSURE" ? "decisionBy.PFM" : "decisionBy.BOARD") },
    { id: "status", header: t("colStatus"), cell: (g) => <StatusBadge label={t(`caseStatus.${g.status}`)} tone={CASE_TONE[g.status]} /> },
    { id: "comment", header: t("colComment"), cell: (g) => g.comment },
  ];
  return (
    <div className="@container min-w-0">
      <DashboardTable
        caption={t("governanceTableTitle")}
        columns={columns}
        rows={[...rows].sort((a, b) => b.submittedAt.localeCompare(a.submittedAt)).slice(0, 30)}
        getRowId={(g) => g.id}
        empty={<EmptyState title={t("governanceEmpty")} />}
      />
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
