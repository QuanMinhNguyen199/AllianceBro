// shortcut: hand-written until ppm-api publishes openapi.json, then move to api-types.
// RAG values, comparisons, progress, cost snapshots and variances are computed by the API.

import type { AlertKind, Rag } from "./model";

export const ragDimensions = ["overall", "schedule", "budget", "scope", "risk", "resource"] as const;
export type RagDimension = (typeof ragDimensions)[number];
export type RagSet = Record<RagDimension, Rag | null>;
export type RagChange = "FIRST" | "BETTER" | "WORSE" | "SAME";

export interface LatestReport {
  period: string;
  publishedAt: string;
  periodStart: string;
  periodEnd: string;
  rag: RagSet;
  change: Record<RagDimension, RagChange>;
  progress: { planned: number; actual: number; pointsBehind: number };
  // `over` is negative when there is headroom
  cost: { actual: number; estimateAtCompletion: number; approvedBudget: number; over: number; overRatio: number };
  attention: { kind: AlertKind; message: string }[];
  summary: string;
  achievements: string;
  nextPriorities: string;
  rationale: string | null;
}

export interface ReportHistoryRow {
  id: string;
  period: string;
  reportedAt: string;
  draft: boolean;
  rag: RagSet;
  narrative: string;
}

export interface InvestmentProjectRow {
  code: string;
  name: string;
  budget: number;
  actual: number;
  forecast: number;
  variance: number;
  health: Rag | null;
}

export interface InvestmentCostItem {
  id: string;
  name: string;
  allocated: number;
  actual: number;
  spentRatio: number;
  forecast: number;
  variance: number;
}

export interface BenefitKpi {
  id: string;
  name: string;
  measuredAt: string | null;
  target: number | null;
  unit: string;
  actual: number | null;
  achievedRatio: number | null;
  note: string;
}

export interface ProjectStatus {
  latest: LatestReport | null;
  publishedCount: number;
  hasDraft: boolean;
  history: ReportHistoryRow[];
  investment: {
    costPlan: number;
    allocated: number;
    notAllocated: number;
    projects: InvestmentProjectRow[];
    costItems: InvestmentCostItem[];
    costItemsTotal: { allocated: number; actual: number; forecast: number; variance: number };
  };
  benefits: BenefitKpi[];
}
