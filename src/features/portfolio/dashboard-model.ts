// shortcut: hand-written until ppm-api publishes openapi.json, then move to api-types.
// Value, risk score parts, forecast at completion, benefits and exceptions are computed by the API;
// the helpers below only filter, group and lay out what the API returns.

import type { HealthCause } from "@/lib/health";

export type Rag = "RED" | "AMBER" | "GREEN";
export type Lifecycle = "IN_DELIVERY" | "DEFERRED" | "STOPPED" | "CLOSED";
export type Phase = "PLANNING" | "INITIATING" | "EXECUTING" | "CLOSING" | "DEFERRED" | "STOPPED" | "CLOSED";
export type MilestoneStatus = "PLANNED" | "AT_RISK" | "MISSED" | "OVERDUE" | "ACHIEVED";

export interface PortfolioProject {
  code: string;
  name: string;
  portfolio: string;
  deliveryModel: string;
  lifecycle: Lifecycle;
  phase: Phase;
  health: Rag | null;
  // areas of the latest report that are not on track, worst first; only the new UI shows them
  healthCauses?: HealthCause[];
  start: string | null;
  end: string | null;
  budget: number;
  spent: number;
  elapsed: number;
  forecast: number;
  benefitsPerYear: number;
  // confirmed bookings in FTE, the what-if default for people released
  bookedFte: number;
  nextMilestone: { name: string; date: string; status: MilestoneStatus } | null;
  allMilestonesAchieved: boolean;
  lateMilestones: number;
  openRisks: number;
  highRisks: number;
  // value = 5-year benefits per 1 EUR forecast cost
  value: number;
  // risk score parts, each 0..2
  risk: { cost: number; schedule: number; raid: number; health: number };
  reasons: string[];
}

export type AttentionKind =
  | "PUSHED_BY_PM"
  | "MILESTONE_MISSED"
  | "MILESTONE_OVERDUE"
  | "RAID_HIGH"
  | "STATUS_RED"
  | "SPEND_AHEAD"
  | "SPEND_BEHIND"
  | "MILESTONE_AT_RISK"
  | "RAID_MEDIUM";

export interface AttentionItem {
  id: string;
  severity: 1 | 2;
  order: number;
  projectCode: string;
  kind: AttentionKind;
  message: string;
  when: string | null;
}

export type ExceptionKind =
  | "REPORTED_HEALTH"
  | "FORECAST_OVERRUN"
  | "RAID_EXPOSURE"
  | "LATE_MILESTONE"
  | "REPORT_OVERDUE"
  | "CLOSURE_CANDIDATE"
  | "CLOSE_OUT";

export interface PortfolioException {
  id: string;
  critical: boolean;
  kind: ExceptionKind;
  projectCode: string;
  detail: string;
  owner: string;
}

export type CaseType = "BUDGET_CHANGE" | "CLOSURE" | "STOP" | "DEFER" | "SWITCH";
export type CaseStatus = "SUBMITTED" | "UNDER_REVIEW" | "DECIDED" | "WITHDRAWN";

export interface GovernanceCase {
  id: string;
  submittedAt: string;
  projectCode: string;
  projectName: string;
  type: CaseType;
  status: CaseStatus;
  comment: string;
}

export const indicatorKeys = ["risk", "issue", "resource", "budget", "workDone"] as const;
export type IndicatorKey = (typeof indicatorKeys)[number];

export interface PortfolioRollup {
  portfolio: string;
  projects: number;
  budget: number;
  spent: number;
  plannedToDate: number;
  forecastVariance: number;
  benefitsPerYear: number;
  forecast: number;
  openRisks: number;
  highRisks: number;
  lateProjects: string[];
  // worst project per indicator, 0..3
  indicators: Record<IndicatorKey, number>;
}

export interface PortfolioDashboard {
  summary: {
    delivery: { total: number; green: number; amber: number; red: number; notReported: number };
    finance: { budget: number; forecast: number; spent: number };
    benefits: { perYear: number; paybackYears: number | null };
    governance: { waiting: number; budgetChange: number; closure: number; board: number };
  };
  portfolioAverageValue: number;
  lifecycleCounts: Record<Phase, number>;
  projects: PortfolioProject[];
  rollups: PortfolioRollup[];
  attention: AttentionItem[];
  boardWaiting: string[];
  milestones: { id: string; date: string; projectCode: string; name: string; status: MilestoneStatus }[];
  exceptions: PortfolioException[];
  governance: GovernanceCase[];
}

export const lifecycleFilters = ["ACTIVE", "IN_DELIVERY", "DEFERRED", "STOPPED", "CLOSED", "ALL"] as const;
export type LifecycleFilter = (typeof lifecycleFilters)[number];

export const isRunning = (p: PortfolioProject) => p.lifecycle !== "STOPPED" && p.lifecycle !== "CLOSED";
export const riskScore = (p: PortfolioProject) => p.risk.cost + p.risk.schedule + p.risk.raid + p.risk.health;
export type RiskLevel = "HIGH" | "MEDIUM" | "LOW";
export const riskLevel = (score: number): RiskLevel => (score >= 5 ? "HIGH" : score >= 3 ? "MEDIUM" : "LOW");

export function filterRegister(projects: PortfolioProject[], search: string, lifecycle: LifecycleFilter): PortfolioProject[] {
  const q = search.trim().toLowerCase();
  return projects.filter((p) => {
    const lc = lifecycle === "ALL" || (lifecycle === "ACTIVE" ? isRunning(p) : p.lifecycle === lifecycle);
    return lc && (!q || p.code.toLowerCase().includes(q) || p.name.toLowerCase().includes(q));
  });
}

const ragRank: Record<Rag, number> = { GREEN: 1, AMBER: 2, RED: 3 };

export function groupByPortfolio(projects: PortfolioProject[]) {
  const map = new Map<string, PortfolioProject[]>();
  for (const p of projects) map.set(p.portfolio, [...(map.get(p.portfolio) ?? []), p]);
  return [...map.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([portfolio, list]) => {
      const rows = [...list].sort((a, b) => a.code.localeCompare(b.code));
      return {
        portfolio,
        rows,
        health: rows.reduce<Rag | null>((w, p) => (p.health && (!w || ragRank[p.health] > ragRank[w]) ? p.health : w), null),
        budget: rows.reduce((s, p) => s + p.budget, 0),
        spent: rows.reduce((s, p) => s + p.spent, 0),
        forecast: rows.reduce((s, p) => s + p.forecast, 0),
        benefitsPerYear: rows.reduce((s, p) => s + p.benefitsPerYear, 0),
        lateMilestones: rows.reduce((s, p) => s + p.lateMilestones, 0),
      };
    });
}

// Matrix layout: x from value (outliers clamped to the right edge), y from the 0..8 risk score.
export function matrixScale(values: number[], average: number): number {
  const cap = 10 * Math.max(average, 0.1);
  const inRange = values.filter((v) => v <= cap);
  return Math.max(0.5, 1.1 * Math.max(inRange.length ? Math.max(...inRange) : 0, 2 * average));
}

export function bubblePosition(value: number, score: number, scale: number) {
  return { left: 4 + 92 * Math.min(1, value / scale), bottom: 5 + (90 * score) / 8 };
}
