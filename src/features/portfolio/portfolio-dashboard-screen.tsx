"use client";

import { useState, type ReactNode } from "react";
import { Table } from "@mantine/core";
import { useLocale, useTranslations } from "next-intl";
import { PageTabs } from "@/components/page-tabs";
import { DashboardTable } from "@/components/shared/data-table/dashboard-table";
import type { DataTableColumn } from "@/components/shared/data-table/data-table";
import { RowAction } from "@/components/shared/data-table/row-actions";
import { TableFrame } from "@/components/shared/data-table/table-frame";
import { HealthBadge, HealthCount } from "@/components/shared/display/health-badge";
import { Section } from "@/components/shared/display/section";
import { StatusBadge } from "@/components/shared/display/status-badge";
import { EmptyState } from "@/components/shared/feedback/empty-state";
import { ViewToggle } from "@/components/shared/filters/view-toggle";
import { ProjectName } from "@/features/projects/components/project-name";
import { ProjectTable } from "@/features/projects/components/project-table";
import { EMPTY_VALUE, formatDate, formatMoney, formatNumber, formatPercent } from "@/lib/formatters";
import { needsActionFirst } from "@/lib/health";
import { useMe } from "@/lib/me";
import { noOrphan } from "@/lib/no-orphan";
import { can } from "@/lib/permissions";
import { cn } from "@/lib/utils";
import {
  groupByPortfolio,
  indicatorKeys,
  isRunning,
  type GovernanceCase,
  type PortfolioDashboard as PortfolioDashboardData,
  type PortfolioException,
  type PortfolioProject,
} from "./dashboard-model";
import { PortfolioOverview } from "./components/portfolio-overview";
import { WhatIfDialog } from "./components/what-if-dialog";
import { proposalBlock, type ProposalInput } from "./what-if";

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
        {tab === "exceptions" && <ExceptionsTab rows={data.exceptions} projects={data.projects} />}
        {tab === "governance" && <GovernanceTab rows={data.governance} />}
      </div>
    </PageTabs>
  );
}

const groupedTable = cn(
  "tabular-nums [&_th]:text-muted-foreground [&_tr>*:first-child]:pl-3 [&_th]:whitespace-nowrap [&_th:first-child]:bg-card",
  "[&_tr>*:first-child]:sticky [&_tr>*:first-child]:left-0 [&_tr>*:first-child]:z-10",
  "[&_tr>*:first-child]:w-[22%] [&_tr>*:first-child]:min-w-48 @lg:[&_tr>*:first-child]:min-w-52",
  "[&_td:first-child]:bg-card [&_td:first-child]:whitespace-normal [&_td:first-child]:wrap-break-word",
  "[&_tr[data-group]>td]:bg-muted [&_tr:hover>td]:bg-row-hover",
);

function RegisterTab({ data, onPropose }: { data: PortfolioDashboardData; onPropose?: Propose }) {
  const t = useTranslations("portfolio.dashboard");
  const { data: me } = useMe();
  const { projects } = data;
  const [whatIfCode, setWhatIfCode] = useState<string | null>(null);
  const whatIfProject = projects.find((p) => p.code === whatIfCode) ?? null;
  const portfolios = [...new Set(projects.map((p) => p.portfolio))].sort((a, b) => a.localeCompare(b));

  return (
    <>
      <ProjectTable
        title={t("registerTitle")}
        rows={projects.map((p) => ({ ...p, spentRatio: p.budget ? p.spent / p.budget : 0, spendSignal: null }))}
        action={
          onPropose &&
          ((p) => p.lifecycle !== "STOPPED" && p.lifecycle !== "CLOSED" && (
            // Without access to the project itself, the row opens the What-if instead.
            <RowAction opensRow={!can(me, "projects.read")} label={t("whatIf.open")} context={p.code} onClick={() => setWhatIfCode(p.code)} />
          ))
        }
      />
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
  const groups = needsActionFirst(groupByPortfolio(projects.filter(isRunning)));
  const variance = (v: number) => <span className={v > 0 ? "text-danger" : undefined}>{`${v > 0 ? "+" : ""}${money(v)}`}</span>;
  const spentBar = (spent: number, budget: number, over: boolean) => (
    <div className="flex min-w-24 items-center gap-2">
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted" aria-hidden>
        <div className={cn("h-full", over ? "bg-danger" : "bg-primary")} style={{ width: `${Math.min(1, budget ? spent / budget : 0) * 100}%` }} />
      </div>
      <span className="text-caption tabular-nums">{formatPercent(budget ? spent / budget : 0, "ratio", locale, 0)}</span>
    </div>
  );
  const headers = [t("colProject"), t("colHealth"), t("colBudget"), t("colActual"), t("colSpent"), t("colForecast"), t("colVariance")];

  return (
    <div className="@container min-w-0">
      <div className="overflow-hidden border-b">
        <TableFrame className={groupedTable}>
          <caption className="sr-only">{t("financialTitle")}</caption>
          <Table.Thead>
            <Table.Tr className="hover:bg-transparent">
              {headers.map((h, i) => (
                <Table.Th key={h} className={cn("px-2", [2, 3, 5, 6].includes(i) && "text-right")}>
                  {h}
                </Table.Th>
              ))}
            </Table.Tr>
          </Table.Thead>
          <Table.Tbody>
            {groups.flatMap((g) => [
              <Table.Tr key={`g-${g.portfolio}`} data-group="" className="font-semibold">
                <Table.Td className="px-2">
                  {g.portfolio}
                </Table.Td>
                <Table.Td className="px-2"><HealthCount rows={g.rows} /></Table.Td>
                <Table.Td className="px-2 text-right tabular-nums">{money(g.budget)}</Table.Td>
                <Table.Td className="px-2 text-right tabular-nums">{money(g.spent)}</Table.Td>
                <Table.Td className="px-2">{spentBar(g.spent, g.budget, g.forecast > g.budget)}</Table.Td>
                <Table.Td className="px-2 text-right tabular-nums">{money(g.forecast)}</Table.Td>
                <Table.Td className="px-2 text-right tabular-nums">{variance(g.forecast - g.budget)}</Table.Td>
              </Table.Tr>,
              ...g.rows.map((p) => (
                <Table.Tr key={p.code} className="hover:bg-row-hover">
                  <Table.Td className="px-3">
                    <ProjectName code={p.code} name={p.name} />
                  </Table.Td>
                  <Table.Td className="px-2"><HealthBadge health={p.health} causes={p.healthCauses} /></Table.Td>
                  <Table.Td className="px-2 text-right tabular-nums">{money(p.budget)}</Table.Td>
                  <Table.Td className="px-2 text-right tabular-nums">{money(p.spent)}</Table.Td>
                  <Table.Td className="px-2">{spentBar(p.spent, p.budget, p.forecast > p.budget)}</Table.Td>
                  <Table.Td className="px-2 text-right tabular-nums">{money(p.forecast)}</Table.Td>
                  <Table.Td className="px-2 text-right tabular-nums">{variance(p.forecast - p.budget)}</Table.Td>
                </Table.Tr>
              )),
            ])}
          </Table.Tbody>
        </TableFrame>
      </div>
    </div>
  );
}

function DeliveryTab({ data }: { data: PortfolioDashboardData }) {
  const t = useTranslations("portfolio.dashboard");
  const locale = useLocale();
  const [mode, setMode] = useState<"R" | "M" | "H">("R");
  const maxSpend = Math.max(1, ...data.rollups.flatMap((r) => [r.budget, r.spent]));
  const maxRisks = Math.max(1, ...data.rollups.map((r) => r.openRisks));
  const compactMoney = (v: number) => formatMoney(v, "EUR", locale);

  return (
    <div className="flex min-w-0 flex-col gap-4 lg:gap-5">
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
            <ViewToggle
              label={t("exposureTitle")}
              value={mode}
              options={(["R", "M", "H"] as const).map(m => ({ value: m, label: t(`exposureMode.${m}`) }))}
              onChange={setMode}
            />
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
                    <span>{t("noneLate")}</span>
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
            <ul className="flex flex-col gap-2 text-body">
              {data.rollups.map((r) => {
                const at = (from: number, to: number) => indicatorKeys.filter((k) => r.indicators[k] >= from && r.indicators[k] <= to).map((k) => t(`indicator.${k}`)).join(", ");
                const levels = ([["RED", at(3, 3)], ["AMBER", at(1, 2)]] as const).filter(([, areas]) => areas);
                return (
                  <li key={r.portfolio} className="flex justify-between gap-4">
                    <span className="font-medium whitespace-nowrap">{r.portfolio}</span>
                    <span className="flex flex-col items-end gap-1 text-right">
                      {levels.length === 0 && <HealthBadge health="GREEN" />}
                      {levels.map(([level, areas]) => (
                        <span key={level} className="wrap-anywhere"><HealthBadge health={level} /> · {noOrphan(areas)}</span>
                      ))}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </Section>
      </div>
    </div>
  );
}

function BenefitsTab({ projects }: { projects: PortfolioProject[] }) {
  const t = useTranslations("portfolio.dashboard");
  const locale = useLocale();
  const money = (v: number) => formatMoney(v, "EUR", locale);
  const columns: DataTableColumn<PortfolioProject>[] = [
    { id: "project", header: t("colProject"), cell: (p) => <ProjectName code={p.code} name={p.name} /> },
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
    { id: "portfolio", header: t("colPortfolio"), cell: (p) => p.portfolio },
    { id: "benefits", header: t("colBenefits"), cell: (p) => (p.benefitsPerYear ? money(p.benefitsPerYear) : noOrphan(t("sharedBenefits"))), align: "right" },
    { id: "forecast", header: t("colForecastCost"), cell: (p) => money(p.forecast), align: "right" },
    { id: "payback", header: t("colPayback"), cell: (p) => (p.benefitsPerYear ? formatNumber(p.forecast / p.benefitsPerYear, locale, 1) : EMPTY_VALUE), align: "right" },
  ];
  return (
    <div className="@container min-w-0">
      <DashboardTable
        caption={t("benefitsTableTitle")}
        columns={columns}
        rows={needsActionFirst(groupByPortfolio(projects)).flatMap((g) => g.rows)}
        getRowId={(p) => p.code}
        empty={<EmptyState />}
      />
    </div>
  );
}

function ExceptionsTab({ rows, projects }: { rows: PortfolioException[]; projects: PortfolioProject[] }) {
  const t = useTranslations("portfolio.dashboard");
  const columns: DataTableColumn<PortfolioException>[] = [
    { id: "project", header: t("colProject"), cell: (e) => <ProjectName code={e.projectCode} name={projects.find((p) => p.code === e.projectCode)?.name} /> },
    { id: "severity", header: t("colSeverity"), cell: (e) => <StatusBadge label={t(e.critical ? "critical" : "watch")} tone={e.critical ? "danger" : "warning"} /> },
    { id: "kind", header: t("colException"), cell: (e) => t(`exception.${e.kind}`) },
    { id: "detail", header: t("colDetail"), className: "min-w-72", cell: (e) => e.detail },
    { id: "owner", header: t("colOwner"), cell: (e) => e.owner.split(", ").map((role) => role.replaceAll(" ", "\u00a0")).join(", ") },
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

const isOpen = (g: GovernanceCase) => g.status === "SUBMITTED" || g.status === "UNDER_REVIEW";

function GovernanceTab({ rows }: { rows: GovernanceCase[] }) {
  const t = useTranslations("portfolio.dashboard");
  const locale = useLocale();
  const columns: DataTableColumn<GovernanceCase>[] = [
    { id: "project", header: t("colProject"), cell: (g) => <ProjectName code={g.projectCode} name={g.projectName} /> },
    { id: "status", header: t("colStatus"), cell: (g) => t(`caseStatus.${g.status}`) },
    { id: "submitted", header: t("colSubmitted"), cell: (g) => formatDate(g.submittedAt, locale) },
    { id: "type", header: t("colType"), cell: (g) => t(`caseType.${g.type}`) },
    { id: "by", header: t("colDecisionBy"), cell: (g) => t(g.type === "BUDGET_CHANGE" || g.type === "CLOSURE" ? "decisionBy.PFM" : "decisionBy.BOARD") },
    { id: "comment", header: t("colComment"), cell: (g) => g.comment },
  ];
  return (
    <div className="@container min-w-0">
      <DashboardTable
        caption={t("governanceTableTitle")}
        columns={columns}
        rows={[...rows].sort((a, b) => Number(isOpen(b)) - Number(isOpen(a)) || b.submittedAt.localeCompare(a.submittedAt)).slice(0, 30)}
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
