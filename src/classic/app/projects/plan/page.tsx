"use client";

import { Suspense } from "react";
import { useTranslations } from "@/classic/i18n";
import { NoAccess } from "@/classic/components/no-access";
import { EmptyState } from "@/classic/components/shared/feedback/empty-state";
import { LoadingState } from "@/classic/components/shared/feedback/loading-state";
import { ProjectPlan } from "@/classic/features/projects/project-plan-screen";
import { demoProjectOverview } from "@/features/projects/demo";
import { toSummary } from "@/features/projects/model";
import { usePlanChanges } from "@/features/projects/mutations";
import { applyPlanChanges, buildDemoPlan } from "@/features/projects/plan-demo";
import { useSelectedProject } from "@/features/projects/use-selected-project";
import { useMe } from "@/lib/me";
import { can } from "@/lib/permissions";

// shortcut: sample data until ppm-api exposes GET /projects and /projects/{code}/plan
const demoProjects = demoProjectOverview.projects.map(toSummary);

export default function PlanPage() {
  const { data: me } = useMe();
  if (!can(me, "projects.read")) return <NoAccess />;

  return (
    <Suspense fallback={<LoadingState variant="block" />}>
      <PlanScreen />
    </Suspense>
  );
}

function PlanScreen() {
  const t = useTranslations("projects.status");
  const { data: me } = useMe();
  const { projects, selected, select } = useSelectedProject(demoProjects);
  const { changesByProject, add } = usePlanChanges();
  if (!selected) return <EmptyState description={t("noProjects")} />;

  // shortcut: sample data plus this session's plan changes until ppm-api exposes the plan write endpoints
  const code = selected.code;
  const now = () => new Date().toISOString();
  const writable = !!changesByProject && selected.lifecycle !== "CLOSED" && can(me, "projects.plan");

  return (
    <ProjectPlan
      key={code}
      projects={projects}
      selected={selected}
      onSelect={select}
      data={applyPlanChanges(buildDemoPlan(code), code, changesByProject?.[code])}
      viewOnly={!can(me, "projects.plan")}
      writes={
        writable
          ? {
              setup: (method, source) => add(code, { kind: "SETUP", method, source, at: now() }),
              addTask: (input, reason) => add(code, { kind: "TASK", id: crypto.randomUUID(), input, reason, at: now() }),
              addMilestone: (input, reason) => add(code, { kind: "MILESTONE", id: crypto.randomUUID(), input, reason, at: now() }),
              rebaseline: () => add(code, { kind: "REBASELINE", at: now() }),
              confirmBaseline: (note) => add(code, { kind: "BASELINE", note, at: now() }),
            }
          : undefined
      }
    />
  );
}
