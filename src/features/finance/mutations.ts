"use client";

import { useDemoState } from "@/hooks/use-demo-state";
import { noChanges, readBudgetChanges, type CostItemChanges } from "./budget-changes";
import { readDecisions, readHandlings, type FundingDecision, type StoppedHandling } from "./funding-review";

// Demo only: IT Finance writes are kept in sessionStorage until ppm-api exposes the endpoints
// (funding GO/return, stopped-project handling, cost items and IT plan confirmation).

export function useFundingDecisions() {
  const { value: decisions, save } = useDemoState<FundingDecision[]>("funding", "finance.funding.read", readDecisions);

  function record(decision: FundingDecision): boolean {
    if (!decisions) return false;
    // A project gets one GO; a return can be followed by a GO after a new Board decision.
    if (decisions.some((d) => d.projectId === decision.projectId && d.type === "GO")) return false;
    return save([decision, ...decisions.filter((d) => d.projectId !== decision.projectId)]);
  }

  return { decisions, record };
}

export function useStoppedHandling() {
  const { value: handlings, save } = useDemoState<StoppedHandling[]>("funding-stopped", "finance.funding.read", readHandlings);

  function confirm(handling: StoppedHandling): boolean {
    // The remaining budget is handled once.
    if (!handlings || handlings.some((h) => h.projectId === handling.projectId)) return false;
    return save([handling, ...handlings]);
  }

  return { handlings, confirm };
}

export function useBudgetChanges() {
  const { value: changesByCase, save } = useDemoState<Record<string, CostItemChanges>>("budget", "finance.budget.read", readBudgetChanges);

  // Returns false when the change could not be saved, so the caller can show an error.
  function update(businessCaseId: string, change: (current: CostItemChanges) => CostItemChanges): boolean {
    if (!changesByCase) return false;
    return save({ ...changesByCase, [businessCaseId]: change(changesByCase[businessCaseId] ?? noChanges) });
  }

  return { changesByCase, update };
}
