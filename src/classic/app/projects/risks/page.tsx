"use client";

import { Suspense } from "react";
import { useTranslations } from "@/classic/i18n";
import { NoAccess } from "@/classic/components/no-access";
import { EmptyState } from "@/classic/components/shared/feedback/empty-state";
import { LoadingState } from "@/classic/components/shared/feedback/loading-state";
import { RisksIssues } from "@/classic/features/projects/risks-issues-screen";
import { demoProjectOverview } from "@/features/projects/demo";
import { toSummary } from "@/features/projects/model";
import { useRaidChanges } from "@/features/projects/mutations";
import { buildDemoRisks } from "@/features/projects/risk-demo";
import { useSelectedProject } from "@/features/projects/use-selected-project";
import { useBudgetChange } from "@/features/projects/use-budget-change";
import { usePmOutcomes } from "@/features/portfolio/mutations";
import { useMe } from "@/lib/me";
import { can } from "@/lib/permissions";

// shortcut: sample data until ppm-api exposes GET /projects and /projects/{code}/raid
const demoProjects = demoProjectOverview.projects.map(toSummary);

export default function RisksPage() {
  const { data: me } = useMe();
  if (!can(me, "projects.read")) return <NoAccess />;

  return (
    <Suspense fallback={<LoadingState variant="block" />}>
      <RisksScreen />
    </Suspense>
  );
}

function RisksScreen() {
  const t = useTranslations("projects.status");
  const { data: me } = useMe();
  const { projects, selected, select } = useSelectedProject(demoProjects);
  const { changesByProject, add } = useRaidChanges();
  const budgetChange = useBudgetChange(selected?.code ?? null, usePmOutcomes().budget);
  if (!selected) return <EmptyState description={t("noProjects")} />;

  // shortcut: sample data plus this session's RAID changes until ppm-api exposes POST /projects/{code}/raid and PATCH /raid/{id}
  const code = selected.code;
  const now = () => new Date().toISOString();
  const writable = !!changesByProject && selected.lifecycle !== "CLOSED" && can(me, "projects.raid");

  // key resets tab, filters and paging when the project changes
  return (
    <RisksIssues
      key={code}
      projects={projects}
      selected={selected}
      onSelect={select}
      data={buildDemoRisks(code, changesByProject?.[code])}
      budgetChange={budgetChange}
      writes={
        writable
          ? {
              add: (input) => add(code, { kind: "ADD", id: crypto.randomUUID(), input, at: now().slice(0, 10) }),
              setStatus: (item, status) => add(code, { kind: "STATUS", id: item.id, status, at: now() }),
              explain: (item, cause, explanation) => add(code, { kind: "EXPLAIN", id: item.id, cause, explanation }),
              push: (item, cause, explanation) => add(code, { kind: "PUSH", id: item.id, cause, explanation, at: now().slice(0, 10) }),
            }
          : undefined
      }
    />
  );
}
