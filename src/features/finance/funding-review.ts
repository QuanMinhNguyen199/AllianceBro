// shortcut: hand-written until ppm-api publishes openapi.json, then move to api-types.
// The API owns the cost breakdown, pool figures and the final check on GO; the checklist here only
// guides the user and enables the buttons, mirroring the Canvas rules.

import type { FundingHistoryItem, FundingOverview, FundingQueueItem, RemainingBudgetHandling } from "./types";

export interface BudgetBucket {
  code: string;
  name: string;
  fiscalYear: number | null;
  // null when the pool budget is not set yet
  pool: number | null;
  committed: number;
}

export interface FundingReview {
  projectId: string;
  code: string;
  name: string;
  plannedStart: string | null;
  plannedEnd: string | null;
  priority: string | null;
  board: {
    businessCase: string;
    withConditions: boolean;
    decidedOn: string;
    fundingRequested: number | null;
    currency: string;
    rationale: string | null;
    conditions: string | null;
  };
  cost: { resources: number | null; oneOff: number | null; sharedOneOff: { amount: number; projects: number } | null; total: number | null };
  // Business Case cost not yet allocated; the default amount
  remaining: number | null;
  returned: boolean;
  defaultBucket: string;
  defaultCostCenter: string | null;
  buckets: BudgetBucket[];
  costCenters: { code: string; name: string }[];
}

export interface FundingForm {
  bucket: string;
  costCenter: string;
  amount: number | null;
  rationale: string;
  confirmed: boolean;
}

export type CheckState = "ok" | "warn" | "fail";

export interface FundingChecks {
  bucket: CheckState;
  amount: CheckState;
  // "warn" when the pool is not set: availability cannot be checked
  pool: CheckState;
  available: number | null;
  match: CheckState;
  confirmed: CheckState;
  // null when the Board set no conditions
  conditions: CheckState | null;
  returned: boolean;
  canGo: boolean;
  canReturn: boolean;
}

export const available = (b: BudgetBucket) => (b.pool === null ? null : b.pool - b.committed);

export function fundingChecks(review: FundingReview, form: FundingForm): FundingChecks {
  const bucket = review.buckets.find((b) => b.code === form.bucket);
  const amount = form.amount ?? 0;
  const free = bucket ? available(bucket) : null;
  const pool: CheckState = !bucket || amount <= 0 ? "fail" : free === null ? "warn" : amount <= free ? "ok" : "fail";
  const hasRationale = form.rationale.trim().length > 0;
  const match: CheckState = (review.remaining !== null && Math.round(amount) === Math.round(review.remaining)) || hasRationale ? "ok" : "fail";
  const conditions: CheckState | null = review.board.withConditions ? (form.confirmed ? "ok" : "fail") : null;
  const checks = {
    bucket: bucket ? "ok" : "fail",
    amount: amount > 0 ? "ok" : "fail",
    pool,
    available: free,
    match,
    confirmed: form.confirmed ? "ok" : "fail",
    conditions,
  } as const;
  const canGo =
    !review.returned &&
    checks.bucket === "ok" &&
    checks.amount === "ok" &&
    pool !== "fail" &&
    match === "ok" &&
    checks.confirmed === "ok";
  return { ...checks, returned: review.returned, canGo, canReturn: !review.returned && hasRationale };
}

// ---------- Demo decisions (stand in for POST /finance/funding/{id}/go and /return) ----------

export interface FundingDecision {
  projectId: string;
  code: string;
  name: string;
  type: "GO" | "RETURNED";
  at: string;
  bucket: string | null;
  costCenter: string | null;
  amount: number | null;
  rationale: string;
}

export function queueSummary(queue: FundingQueueItem[]) {
  const open = queue.filter((q) => q.status !== "RETURNED");
  return {
    awaitingCount: open.length,
    queueBusinessCaseCost: open.reduce<number | null>((sum, q) =>
      sum === null || q.businessCaseCost === null ? null : sum + q.businessCaseCost, 0),
    returnedCount: queue.length - open.length,
  };
}

// Applies locally saved decisions so the list reflects them: GO leaves the queue, a return marks the row.
export function applyDecisions(overview: FundingOverview, decisions: FundingDecision[], by: string | null): FundingOverview {
  if (decisions.length === 0) return overview;
  const go = new Set(decisions.filter((d) => d.type === "GO").map((d) => d.projectId));
  const returned = new Set(decisions.filter((d) => d.type === "RETURNED").map((d) => d.projectId));
  const queue = overview.queue
    .filter((q) => !go.has(q.projectId))
    .map((q) => (returned.has(q.projectId) ? { ...q, status: "RETURNED" as const } : q));
  const history: FundingHistoryItem[] = decisions.map((d) => ({
    id: `local-${d.projectId}-${d.type}`,
    decidedAt: d.at,
    projectCode: d.code,
    projectName: d.name,
    decision: d.type,
    costCenterCode: d.type === "GO" ? d.bucket : null,
    allocatedBudget: d.type === "GO" ? d.amount : null,
    resolved: false,
    decidedBy: by,
    comment: d.rationale || null,
  }));
  return {
    ...overview,
    summary: { ...overview.summary, ...queueSummary(queue) },
    queue,
    history: [...history, ...overview.history],
  };
}

export function readDecisions(raw: string | null): FundingDecision[] {
  if (!raw) return [];
  try {
    const data: unknown = JSON.parse(raw);
    return Array.isArray(data) ? data.filter((d): d is FundingDecision => !!d && typeof d === "object" && "projectId" in d && "type" in d) : [];
  } catch {
    return [];
  }
}

// ---------- Remaining budget of stopped projects ----------

export interface StoppedHandling {
  projectId: string;
  handling: RemainingBudgetHandling;
  targetBucket: string | null;
  at: string;
}

// The receiving bucket is required only when moving the budget.
export const handlingValid = (handling: RemainingBudgetHandling, targetBucket: string | null) =>
  handling !== "MOVE_TO_BUCKET" || !!targetBucket;

export function applyHandlings(overview: FundingOverview, handlings: StoppedHandling[]): FundingOverview {
  if (handlings.length === 0) return overview;
  const byId = new Map(handlings.map((h) => [h.projectId, h]));
  return {
    ...overview,
    stopped: overview.stopped.map((p) => {
      const h = byId.get(p.projectId);
      return h && !p.handling ? { ...p, handling: h.handling, targetBucketCode: h.targetBucket } : p;
    }),
  };
}

export function readHandlings(raw: string | null): StoppedHandling[] {
  if (!raw) return [];
  try {
    const data: unknown = JSON.parse(raw);
    return Array.isArray(data) ? data.filter((d): d is StoppedHandling => !!d && typeof d === "object" && "projectId" in d && "handling" in d) : [];
  } catch {
    return [];
  }
}
