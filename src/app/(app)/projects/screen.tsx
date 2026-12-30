"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { NoAccess } from "@/components/no-access";
import { LoadingState } from "@/components/shared/feedback/loading-state";
import { demoProjectOverview } from "@/features/projects/demo";
import { reword, withCauses } from "@/features/projects/health-demo";
import { buildDemoClosure, demoKickoffQueue } from "@/features/projects/lifecycle-demo";
import { applyKickoffs } from "@/features/projects/lifecycle-model";
import { useBudgetChangeRequests, useClosureRequests, useKickoffs } from "@/features/projects/mutations";
import { ProjectOverview } from "@/features/projects/project-overview-screen";
import { usePmOutcomes } from "@/features/portfolio/mutations";
import { closureKey } from "@/features/portfolio/pm-requests";
import { useMe } from "@/lib/me";
import { can } from "@/lib/permissions";

const sample = { ...reword(demoProjectOverview), projects: withCauses(demoProjectOverview.projects) };

export default function ProjectsPage() {
  const { data: me } = useMe();
  if (!can(me, "projects.read")) return <NoAccess />;

  return (
    <Suspense fallback={<LoadingState variant="block" />}>
      <OverviewScreen />
    </Suspense>
  );
}

function OverviewScreen() {
  const { data: me } = useMe();
  // set by links such as the Board decision popup: /projects?project=<code>
  const focus = useSearchParams().get("project");
  const { kickoffs } = useKickoffs();
  const { closures, request } = useClosureRequests();
  const { requests: budgetChanges } = useBudgetChangeRequests();
  const outcomes = usePmOutcomes();

  // shortcut: sample data plus this session's kick-offs, closure requests, approved budget changes and the
  // Portfolio Manager's decisions until ppm-api exposes GET /projects/overview
  const started = new Set((kickoffs ?? []).map((k) => k.code));
  const outcomeOf = (code: string) => {
    const c = (closures ?? []).find((x) => x.code === code);
    return c ? outcomes.closures[closureKey(c)] : undefined;
  };
  const closed = new Set((closures ?? []).filter((c) => outcomeOf(c.code)?.approved).map((c) => c.code));
  const returned = (closures ?? []).filter((c) => outcomeOf(c.code)?.approved === false).map((c) => c.code);
  const extra = (code: string) => (budgetChanges ?? []).filter((r) => r.code === code && outcomes.budget[r.id]?.approved).reduce((s, r) => s + r.amount, 0);
  const data = {
    ...sample,
    awaitingKickoff: applyKickoffs(demoKickoffQueue, kickoffs ?? []).waiting.length,
    projects: sample.projects.map((p) => {
      const row = started.has(p.code) && p.phase === "AWAITING_KICKOFF" ? { ...p, phase: "INITIATING" as const } : p;
      const budget = { ...row, approvedBudget: row.approvedBudget + extra(p.code) };
      return closed.has(p.code) ? { ...budget, lifecycle: "CLOSED" as const, phase: "CLOSED" as const } : budget;
    }),
  };

  // key resets the search when another project is opened
  return (
    <ProjectOverview
      key={focus ?? ""}
      data={data}
      focus={focus}
      closure={{
        requested: (closures ?? []).filter((c) => !returned.includes(c.code) && !closed.has(c.code)).map((c) => c.code),
        infoOf: (code) => {
          const info = buildDemoClosure(code);
          const comment = returned.includes(code) ? outcomeOf(code)?.comment : undefined;
          return info && comment ? { ...info, returnedComment: comment } : info;
        },
        onSubmit: closures && can(me, "projects.close") ? (record) => request(record, returned) : undefined,
      }}
    />
  );
}
