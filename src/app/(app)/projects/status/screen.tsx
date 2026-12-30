"use client";

import { Suspense } from "react";
import { useTranslations } from "next-intl";
import { NoAccess } from "@/components/no-access";
import { EmptyState } from "@/components/shared/feedback/empty-state";
import { LoadingState } from "@/components/shared/feedback/loading-state";
import { StatusReports } from "@/features/projects/status-reports-screen";
import { demoProjectOverview } from "@/features/projects/demo";
import { toSummary } from "@/features/projects/model";
import { useBenefitActuals, useStatusReports } from "@/features/projects/mutations";
import { demoStatus } from "@/features/projects/health-demo";
import { applyStatusWrites, buildDemoSuggestion } from "@/features/projects/status-demo";
import { reportBlock } from "@/features/projects/status-report-form";
import { useSelectedProject } from "@/features/projects/use-selected-project";
import { useBudgetChange } from "@/features/projects/use-budget-change";
import { usePmOutcomes } from "@/features/portfolio/mutations";
import { useMe } from "@/lib/me";
import { can } from "@/lib/permissions";

// shortcut: sample data until ppm-api exposes GET /projects and /projects/{code}/status-reports
const demoProjects = demoProjectOverview.projects.map(toSummary);

export default function StatusPage() {
  const { data: me } = useMe();
  if (!can(me, "projects.read")) return <NoAccess />;

  return (
    <Suspense fallback={<LoadingState variant="block" />}>
      <StatusScreen />
    </Suspense>
  );
}

function StatusScreen() {
  const t = useTranslations("projects.status");
  const { data: me } = useMe();
  const { projects, selected, select } = useSelectedProject(demoProjects);
  const { reports, saveReport } = useStatusReports();
  const { benefits, saveActual } = useBenefitActuals();
  const budgetChange = useBudgetChange(selected?.code ?? null, usePmOutcomes().budget);
  if (!selected) return <EmptyState title={t("noProjects")} />;

  // shortcut: sample data plus this session's reports and benefit actuals until ppm-api exposes the status report endpoints
  const code = selected.code;
  const suggestion = buildDemoSuggestion(code);
  const mine = (reports ?? []).filter((r) => r.code === code);
  const data = applyStatusWrites(demoStatus(code, selected.health), suggestion, mine, (benefits ?? []).filter((b) => b.code === code));
  const draft = mine.find((r) => r.week === suggestion.week && r.status === "DRAFT") ?? null;
  const publishedThisWeek = data.history.some((h) => !h.draft && h.period === `Week ${suggestion.week}`);
  const writable = !!reports && !!benefits && can(me, "projects.report");

  return (
    <StatusReports
      key={code}
      projects={projects}
      selected={selected}
      onSelect={select}
      data={data}
      budgetChange={budgetChange}
      writes={
        writable
          ? {
              suggestion,
              draft: draft?.form ?? null,
              block: reportBlock(selected.lifecycle === "CLOSED", publishedThisWeek, !!draft),
              saveReport: (form, status) => saveReport({ code, week: suggestion.week, status, form, at: new Date().toISOString() }),
              saveBenefit: (benefit, actual, note) => saveActual({ code, benefitId: benefit.id, actual, note, at: new Date().toISOString() }),
            }
          : undefined
      }
    />
  );
}
