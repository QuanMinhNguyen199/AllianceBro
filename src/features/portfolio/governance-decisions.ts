// shortcut: hand-written until ppm-api exposes POST /portfolio/budget-changes/{id}/decision. The API owns
// the rules; these mirror BudChg so the demo answers the same way.

import type { BudgetChangeQueue, DecidedRequest } from "./budget-change-model";

export interface GovernanceDecision {
  requestId: string;
  approved: boolean;
  // required when rejecting; the Project Manager sees it
  comment: string;
  at: string;
}

export const validateGovernanceDecision = (approved: boolean, comment: string): "comment" | null => (approved || comment.trim() ? null : "comment");

// Moves decided requests into the decided list.
export function applyGovernanceDecisions(queue: BudgetChangeQueue, decisions: GovernanceDecision[]): BudgetChangeQueue {
  if (!decisions.length) return queue;
  const byId = new Map(decisions.map((d) => [d.requestId, d]));
  const decided: DecidedRequest[] = queue.waiting
    .filter((r) => byId.has(r.id))
    .map((r) => {
      const d = byId.get(r.id)!;
      return {
        id: `d-${r.id}`,
        type: r.type,
        projectCode: r.projectCode,
        projectName: r.projectName,
        approved: d.approved,
        decidedAt: d.at.slice(0, 10),
        amount: r.type === "BUDGET_CHANGE" ? r.amount : null,
        requestKey: r.type === "BUDGET_CHANGE" ? r.requestKey : null,
        comment: d.comment.trim() || null,
      };
    });
  return { waiting: queue.waiting.filter((r) => !byId.has(r.id)), decided: [...decided, ...queue.decided] };
}

export function readGovernanceDecisions(raw: string | null): GovernanceDecision[] {
  if (!raw) return [];
  try {
    const data: unknown = JSON.parse(raw);
    return Array.isArray(data) ? data.filter((d): d is GovernanceDecision => !!d && typeof d === "object" && "requestId" in d && "approved" in d) : [];
  } catch {
    return [];
  }
}
