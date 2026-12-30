"use client";

import { NoAccess } from "@/classic/components/no-access";
import { useBudgetChangeRequests, useClosureRequests } from "@/features/projects/mutations";
import { demoBudgetChanges } from "@/features/portfolio/budget-change-demo";
import { BudgetChanges } from "@/classic/features/portfolio/budget-changes-screen";
import { applyGovernanceDecisions } from "@/features/portfolio/governance-decisions";
import { useGovernanceDecisions } from "@/features/portfolio/mutations";
import { fromProjectRequests } from "@/features/portfolio/pm-requests";
import { useMe } from "@/lib/me";
import { can } from "@/lib/permissions";

export default function BudgetChangesPage() {
  const { data: me } = useMe();
  const { requests } = useBudgetChangeRequests();
  const { closures } = useClosureRequests();
  const { decisions, decide } = useGovernanceDecisions();
  if (!can(me, "portfolio.read")) return <NoAccess />;

  // shortcut: sample data plus this session's PM requests and decisions until ppm-api exposes GET /portfolio/budget-changes
  const queue = { ...demoBudgetChanges, waiting: [...demoBudgetChanges.waiting, ...fromProjectRequests(requests ?? [], closures ?? [])] };
  const writable = !!decisions && can(me, "portfolio.decide");
  return (
    <BudgetChanges
      data={applyGovernanceDecisions(queue, decisions ?? [])}
      onDecide={writable ? (r, approved, comment) => decide({ requestId: r.id, approved, comment, at: new Date().toISOString() }) : undefined}
    />
  );
}
