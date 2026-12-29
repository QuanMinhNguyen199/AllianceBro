"use client";

import { useDemoState } from "@/hooks/use-demo-state";
import { useBudgetChangeRequests, useClosureRequests } from "@/features/projects/mutations";
import { readGovernanceDecisions, type GovernanceDecision } from "./governance-decisions";
import { pmOutcomes } from "./pm-requests";
import { demoDeferral, demoPortfolioDashboard } from "./dashboard-demo";
import { listProposals, nextProposalId, readProposals, type PortfolioProposal, type ProposalInput, type ProposalRecord } from "./what-if";

// Demo only: Portfolio Manager decisions are kept in sessionStorage until ppm-api exposes
// POST /portfolio/budget-changes/{id}/decision.

export function useGovernanceDecisions() {
  const { value: decisions, save } = useDemoState<GovernanceDecision[]>("portfolio-decisions", "projects.read", readGovernanceDecisions);

  // One decision per request.
  function decide(record: GovernanceDecision): boolean {
    if (!decisions || decisions.some((d) => d.requestId === record.requestId)) return false;
    return save([record, ...decisions]);
  }

  return { decisions, decide };
}

// shortcut: demo bridge. The PM screens read the Portfolio Manager's decisions on their own requests;
// with ppm-api the request status comes back on the PM endpoints instead.
export function usePmOutcomes() {
  const { decisions } = useGovernanceDecisions();
  const { requests } = useBudgetChangeRequests();
  const { closures } = useClosureRequests();
  return pmOutcomes(requests ?? [], closures ?? [], decisions ?? []);
}

// Demo only: Portfolio Manager proposals to the Board (POST /portfolio/proposals). Writing is gated by
// portfolio.decide on the page; the Board decision screen reads them with usePortfolioProposals.
export function useProposals() {
  const { value: proposals, save } = useDemoState<ProposalRecord[]>("portfolio-proposals", "ppm.access", readProposals);

  function propose(code: string, input: ProposalInput, by: string): boolean {
    if (!proposals) return false;
    return save([{ ...input, id: nextProposalId(proposals, code), code, by, at: new Date().toISOString() }, ...proposals]);
  }

  return { proposals, propose };
}

// For the Board decision screen (FE-04 part B): proposals newest first, undefined while loading.
export function usePortfolioProposals(): PortfolioProposal[] | undefined {
  const { proposals } = useProposals();
  // shortcut: project names from the sample dashboard until GET /portfolio/proposals returns them
  return proposals ? listProposals([...proposals, demoDeferral], demoPortfolioDashboard.projects) : undefined;
}
