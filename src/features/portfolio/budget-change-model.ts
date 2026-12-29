// shortcut: hand-written until ppm-api publishes openapi.json, then move to api-types.
// Amounts are in EUR; spent, budget after approval, unspent and over-budget figures come from the API.

interface RequestBase {
  id: string;
  projectCode: string;
  projectName: string;
  submittedAt: string;
  submittedBy: string | null;
}

export interface BudgetChangeRequest extends RequestBase {
  type: "BUDGET_CHANGE";
  requestKey: string | null;
  // negative releases budget, positive asks for more
  amount: number;
  allocatedBudget: number;
  spent: number;
  budgetAfter: number;
  reason: string | null;
}

export interface ClosureRequest extends RequestBase {
  type: "CLOSURE";
  closureReason: string | null;
  allocatedBudget: number;
  finalCost: number;
  unspent: number;
  overBudget: number | null;
  handover: string | null;
  lessonsLearned: string | null;
}

export type GovernanceRequest = BudgetChangeRequest | ClosureRequest;

export interface DecidedRequest {
  id: string;
  type: "BUDGET_CHANGE" | "CLOSURE";
  projectCode: string;
  projectName: string;
  approved: boolean;
  decidedAt: string;
  amount: number | null;
  requestKey: string | null;
  comment: string | null;
}

export interface BudgetChangeQueue {
  waiting: GovernanceRequest[];
  decided: DecidedRequest[];
}

export const sortWaiting = (list: GovernanceRequest[]) => [...list].sort((a, b) => b.submittedAt.localeCompare(a.submittedAt));
export const latestDecided = (list: DecidedRequest[]) => [...list].sort((a, b) => b.decidedAt.localeCompare(a.decidedAt)).slice(0, 10);
