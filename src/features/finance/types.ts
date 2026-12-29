// shortcut: hand-written until ppm-api publishes openapi.json, then move to api-types.
// Amounts are in EUR, already converted and computed by the API.

export type FundingQueueStatus = "AWAITING" | "AWAITING_CONDITIONS" | "RETURNED";

export interface FundingQueueItem {
  projectId: string;
  code: string;
  name: string;
  businessCaseName: string | null;
  businessCaseCost: number | null;
  resourceCost: number | null;
  status: FundingQueueStatus;
}

export type FundingDecisionType = "GO" | "RETURNED";

export interface FundingHistoryItem {
  id: string;
  decidedAt: string;
  projectCode: string;
  projectName: string;
  decision: FundingDecisionType;
  // GO only
  costCenterCode: string | null;
  allocatedBudget: number | null;
  // RETURNED only
  resolved: boolean;
  decidedBy: string | null;
  comment: string | null;
}

export type RemainingBudgetHandling = "RETURN_TO_FINANCE" | "KEEP_IN_SHARED_FUND" | "MOVE_TO_BUCKET";

export interface StoppedProjectItem {
  projectId: string;
  code: string;
  name: string;
  budget: number;
  remaining: number;
  // null until the IT Finance Controller confirms the handling
  handling: RemainingBudgetHandling | null;
  targetBucketCode: string | null;
}

export interface FundingSummary {
  awaitingCount: number;
  queueBusinessCaseCost: number | null;
  returnedCount: number;
  stoppedWithBudgetCount: number;
}

export interface FundingOverview {
  summary: FundingSummary;
  queue: FundingQueueItem[];
  history: FundingHistoryItem[];
  stopped: StoppedProjectItem[];
  // buckets that can receive the remaining budget of a stopped project
  buckets: { code: string; name: string }[];
}
