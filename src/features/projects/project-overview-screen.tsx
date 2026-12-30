"use client";

import { useState } from "react";
import Link from "next/link";
import { Button } from "@mantine/core";
import { Archive, FileText, Rocket } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { DashboardTable } from "@/components/shared/data-table/dashboard-table";
import type { DataTableColumn } from "@/components/shared/data-table/data-table";
import { RowMenu } from "@/components/shared/data-table/row-actions";
import { Section } from "@/components/shared/display/section";
import { StatCard, StatStrip } from "@/components/shared/display/stat-card";
import { EmptyState } from "@/components/shared/feedback/empty-state";
import { EMPTY_VALUE, formatNumber } from "@/lib/formatters";
import { noOrphan } from "@/lib/no-orphan";
import { ClosurePanel } from "./components/closure-panel";
import { AttentionCard, UpcomingCard } from "./components/overview-cards";
import { ProjectName, projectHref } from "./components/project-name";
import { ProjectTable, type ProjectTableRow } from "./components/project-table";
import type { ClosureInfo, ClosureRecord } from "./lifecycle-model";
import { indicatorKeys, sortAttention, type ProjectOverview as ProjectOverviewData } from "./model";

export interface OverviewClosure {
  // projects that already have an open closure request
  requested: string[];
  infoOf: (code: string) => ClosureInfo | null;
  // undefined for users who cannot request a closure; returns false when nothing was saved
  onSubmit?: (record: ClosureRecord) => boolean;
}

// focus = the project code from ?project=, e.g. when opened from the Board decision screen
export function ProjectOverview({ data, closure, focus = null }: { data: ProjectOverviewData; closure?: OverviewClosure; focus?: string | null }) {
  const t = useTranslations("projects.overview");
  const tc = useTranslations("projects");
  const locale = useLocale();
  const { kpis } = data;
  const [closing, setClosing] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const closingInfo = closing ? (closure?.infoOf(closing) ?? null) : null;

  function submitClosure(record: ClosureRecord) {
    if (!closure?.onSubmit?.(record)) return false;
    setClosing(null);
    setNotice(tc("closure.sent"));
    return true;
  }

  function rowMenu(row: ProjectTableRow) {
    const open = row.lifecycle === "IN_DELIVERY";
    const requested = closure?.requested.includes(row.code) ?? false;
    return (
      <div className="flex items-center justify-end gap-1">
        {open && requested && <span className="whitespace-nowrap">{tc("closure.pending")}</span>}
        <RowMenu
          context={row.name}
          items={[
            { label: t("report"), icon: <FileText aria-hidden />, href: projectHref("status", row.code) },
            ...(open && !requested && closure?.onSubmit ? [{ label: tc("closure.close"), icon: <Archive aria-hidden />, onClick: () => setClosing(row.code) }] : []),
          ]}
        />
      </div>
    );
  }

  return (
    <div className="@container flex flex-col gap-5 lg:gap-6">
      <h1 className="sr-only">{t("title")}</h1>
      {notice && (
        <p role="status" className="rounded-lg border border-success-border bg-success-subtle px-4 py-3 text-body text-success">
          {notice}
        </p>
      )}

      {closingInfo && closure?.onSubmit && <ClosurePanel key={closingInfo.code} info={closingInfo} onSubmit={submitClosure} onCancel={() => setClosing(null)} />}

      <div className="grid gap-4 @min-[65rem]:grid-cols-3">
        <AttentionCard
          items={sortAttention(data.attention).map((item) => ({ ...item, label: t(`alert.${item.kind}`) }))}
          actions={
            data.awaitingKickoff > 0 && (
              <Button component={Link} href="/projects/kickoff" size="md" leftSection={<Rocket aria-hidden />}>{t("kickoffAction")}</Button>
            )
          }
        />
        <UpcomingCard title={t("upcomingTitle")} empty={t("upcomingEmpty")} milestones={data.upcoming} />
      </div>
      <ProjectTable
        title={t("projectsTitle")}
        rows={data.projects.map((p) => ({ ...p, budget: p.approvedBudget }))}
        groupings={["portfolio", "deliveryModel"]}
        focus={focus}
        action={rowMenu}
      />
      <StatStrip>
        <StatCard label={t("kpiReports")} value={formatNumber(kpis.statusReportsDue, locale)} />
        <StatCard label={t("kpiMilestones")} value={formatNumber(kpis.milestonesIn30Days, locale)} />
        <StatCard label={t("kpiTasks")} value={formatNumber(kpis.overdueTasks, locale)} />
        <StatCard label={t("kpiBookings")} value={formatNumber(kpis.bookingRequests, locale)} />
      </StatStrip>
      <IndicatorsCard data={data} />
    </div>
  );
}

function IndicatorsCard({ data }: { data: ProjectOverviewData }) {
  const t = useTranslations("projects.overview");
  const level = useTranslations("shared.health");
  type Row = ProjectOverviewData["indicators"][number];
  // Each cell says what is wrong; an area with nothing wrong stays empty.
  const columns: DataTableColumn<Row>[] = [
    { id: "project", header: t("colProject"), cell: (r) => <ProjectName code={r.code} name={r.name} /> },
    ...indicatorKeys.map((k): DataTableColumn<Row> => ({
      id: k,
      header: t(`indicator.${k}`),
      className: "min-w-36",
      cell: (r) => {
        const { score, reason } = r.scores[k];
        if (score === 0) return EMPTY_VALUE;
        return (
          <span className={score === 3 ? "text-danger" : "text-warning"}>
            <span className="sr-only">{level(score === 3 ? "RED" : "AMBER")}: </span>
            {noOrphan(reason)}
          </span>
        );
      },
    })),
  ];
  return (
    <Section title={t("indicatorsTitle")}>
      <div>
        <DashboardTable caption={t("indicatorsTitle")} columns={columns} rows={data.indicators} getRowId={(r) => r.code} empty={<EmptyState title={t("indicatorsEmpty")} />} />
      </div>
    </Section>
  );
}
