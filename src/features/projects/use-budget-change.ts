"use client";

import { useMe } from "@/lib/me";
import { can } from "@/lib/permissions";
import { openRequest, type GovernanceOutcome } from "./budget-change";
import type { BudgetChangeAccess } from "./components/budget-change-button";
import { demoProjectOverview } from "./demo";
import { useBudgetChangeRequests } from "./mutations";

// shortcut: builds the budget change entry for a project from sample data until ppm-api exposes the
// project budget and POST /projects/{code}/budget-changes. outcomes = the Portfolio Manager's decisions.
export function useBudgetChange(code: string | null, outcomes: Record<string, GovernanceOutcome>): BudgetChangeAccess | undefined {
  const { data: me } = useMe();
  const { requests, request } = useBudgetChangeRequests();
  const project = demoProjectOverview.projects.find((p) => p.code === code);
  if (!code || !project || !requests || project.lifecycle !== "IN_DELIVERY" || !can(me, "projects.report")) return undefined;

  const mine = requests.filter((r) => r.code === code);
  const decided = mine.find((r) => outcomes[r.id]);
  const approved = mine.filter((r) => outcomes[r.id]?.approved).reduce((s, r) => s + r.amount, 0);
  return {
    code,
    budget: project.approvedBudget + approved,
    donors: demoProjectOverview.projects.filter((p) => p.code !== code && p.lifecycle === "IN_DELIVERY").map((p) => ({ code: p.code, name: p.name })),
    pending: !!openRequest(requests, outcomes, code),
    last: decided ? { amount: decided.amount, ...outcomes[decided.id] } : null,
    submit: (input) => request({ ...input, id: crypto.randomUUID(), code, at: new Date().toISOString() }, outcomes),
  };
}
