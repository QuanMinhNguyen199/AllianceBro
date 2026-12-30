"use client";

import { Suspense, useState } from "react";
import { useTranslations } from "@/classic/i18n";
import { NoAccess } from "@/classic/components/no-access";
import { EmptyState } from "@/classic/components/shared/feedback/empty-state";
import { LoadingState } from "@/classic/components/shared/feedback/loading-state";
import { ProjectResources } from "@/classic/features/projects/project-resources-screen";
import { demoProjectOverview } from "@/features/projects/demo";
import { toSummary } from "@/features/projects/model";
import { useBookingRequests } from "@/features/projects/mutations";
import { applyBookingRequests, buildDemoResources } from "@/features/projects/resource-demo";
import type { CoverageScale, ReportingPeriod } from "@/features/projects/resource-model";
import { useSelectedProject } from "@/features/projects/use-selected-project";
import type { BookingRequestRecord, RmOutcome } from "@/features/projects/booking-request";
import { decisionNote, type DecisionRecord } from "@/features/resources/decisions";
import { useBookingDecisions } from "@/features/resources/mutations";
import { fromProjectRequests } from "@/features/resources/pm-requests";
import { useMe } from "@/lib/me";
import { can } from "@/lib/permissions";

// shortcut: sample data until ppm-api exposes GET /projects and /projects/{code}/resources
const demoProjects = demoProjectOverview.projects.map(toSummary);

export default function ResourcesPage() {
  const { data: me } = useMe();
  if (!can(me, "projects.read")) return <NoAccess />;

  return (
    <Suspense fallback={<LoadingState variant="block" />}>
      <ResourcesScreen />
    </Suspense>
  );
}

function ResourcesScreen() {
  const t = useTranslations("projects.status");
  const [period, setPeriod] = useState<ReportingPeriod>("FULL");
  const [scale, setScale] = useState<CoverageScale>("MONTH");
  const { data: me } = useMe();
  const { projects, selected, select } = useSelectedProject(demoProjects);
  const { requests, request } = useBookingRequests();
  const { decisions } = useBookingDecisions();
  if (!selected) return <EmptyState description={t("noProjects")} />;

  // shortcut: sample data plus this session's booking requests and the Resource Manager's decisions on them
  // until ppm-api exposes POST /projects/{code}/booking-requests
  const code = selected.code;
  const mine = (requests ?? []).filter((r) => r.code === code);
  const outcomes = rmOutcomes(mine, decisions ?? []);
  const writable = !!requests && selected.lifecycle !== "CLOSED" && can(me, "projects.booking");

  return (
    <ProjectResources
      projects={projects}
      selected={selected}
      onSelect={select}
      period={period}
      onPeriodChange={setPeriod}
      onScaleChange={setScale}
      data={applyBookingRequests(buildDemoResources(code, period, scale), mine, outcomes)}
      onRequest={writable ? (input) => request({ ...input, id: crypto.randomUUID(), code, at: new Date().toISOString() }) : undefined}
    />
  );
}

// RM decisions keyed by the PM request id; the RM queue prefixes bridged requests with "pm-".
function rmOutcomes(requests: BookingRequestRecord[], decisions: DecisionRecord[]): Record<string, RmOutcome> {
  const queued = new Map(fromProjectRequests(requests).map((r) => [r.id, r]));
  return Object.fromEntries(
    decisions.flatMap((d) => {
      const r = queued.get(d.requestId);
      if (!r) return [];
      return [[d.requestId.slice(3), { allocation: d.allocation, declined: d.kind === "DECLINE", note: decisionNote(r, d) }]];
    }),
  );
}
