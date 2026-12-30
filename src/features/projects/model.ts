// shortcut: hand-written until ppm-api publishes openapi.json, then move to api-types.
// Amounts are in EUR. Health, phase, ratios, alerts and indicator scores are computed by the API;
// the helpers below only filter, group and order what the API returns.

import type { HealthCause } from "@/lib/health";

export type Rag = "RED" | "AMBER" | "GREEN";
export type Lifecycle = "IN_DELIVERY" | "DEFERRED" | "STOPPED" | "CLOSED";
export type Phase =
  | "AWAITING_KICKOFF"
  | "PLANNING"
  | "INITIATING"
  | "EXECUTING"
  | "CLOSING"
  | "DEFERRED"
  | "STOPPED"
  | "CLOSED";
export type MilestoneStatus = "PLANNED" | "AT_RISK" | "MISSED" | "ACHIEVED" | "OVERDUE";
export type SpendSignal = "AHEAD" | "BEHIND" | null;

export interface ProjectRow {
  code: string;
  name: string;
  portfolio: string;
  deliveryModel: string;
  lifecycle: Lifecycle;
  phase: Phase;
  // null when the project has no status report yet
  health: Rag | null;
  // areas of the latest report that are not on track, worst first; only the new UI shows them
  healthCauses?: HealthCause[];
  start: string | null;
  end: string | null;
  approvedBudget: number;
  actualSpend: number;
  spentRatio: number;
  elapsedRatio: number;
  spendSignal: SpendSignal;
  nextMilestone: { name: string; date: string; status: MilestoneStatus } | null;
  // true when every milestone is achieved; false with a null nextMilestone means none planned yet
  allMilestonesAchieved: boolean;
  lateMilestones: number;
  openRisks: number;
  highRisks: number;
}

// Header data shared by the single-project screens (plan, status, risks, resources).
export type ProjectSummary = Pick<ProjectRow, "code" | "name" | "portfolio" | "lifecycle" | "phase" | "health" | "start" | "end">;

export const toSummary = ({ code, name, portfolio, lifecycle, phase, health, start, end }: ProjectRow): ProjectSummary => ({
  code,
  name,
  portfolio,
  lifecycle,
  phase,
  health,
  start,
  end,
});

export type AlertKind =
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
  kind: AlertKind;
  message: string;
  when: string | null;
}

export type IndicatorScore = 0 | 1 | 2 | 3;
export const indicatorKeys = ["risk", "issue", "resource", "budget", "workDone"] as const;
export type IndicatorKey = (typeof indicatorKeys)[number];

export interface HealthIndicatorRow {
  code: string;
  name: string;
  scores: Record<IndicatorKey, { score: IndicatorScore; reason: string }>;
}

export interface UpcomingMilestone {
  id: string;
  date: string;
  projectCode: string;
  name: string;
  status: MilestoneStatus;
}

export interface ProjectOverview {
  awaitingKickoff: number;
  kpis: {
    statusReportsDue: number;
    milestonesIn30Days: number;
    milestonesAtRisk: number;
    milestonesLate: number;
    overdueTasks: number;
    blockedTasks: number;
    inProgressTasks: number;
    bookingRequests: number;
    declinedBookings: number;
  };
  projects: ProjectRow[];
  attention: AttentionItem[];
  // top rows, already ordered worst first by the API
  indicators: HealthIndicatorRow[];
  indicatorsMore: number;
  upcoming: UpcomingMilestone[];
}

export const lifecycleFilters = ["ACTIVE", "IN_DELIVERY", "DEFERRED", "STOPPED", "CLOSED", "ALL"] as const;
export type LifecycleFilter = (typeof lifecycleFilters)[number];
export type GroupBy = "portfolio" | "deliveryModel";

const ragRank: Record<Rag, number> = { GREEN: 1, AMBER: 2, RED: 3 };

// "Active" in the project list keeps Deferred projects, like the Canvas app; the KPI tiles do not.
export function matchesLifecycle(row: Pick<ProjectRow, "lifecycle">, filter: LifecycleFilter): boolean {
  if (filter === "ALL") return true;
  if (filter === "ACTIVE") return row.lifecycle !== "STOPPED" && row.lifecycle !== "CLOSED";
  return row.lifecycle === filter;
}

export function matchesSearch(row: Pick<ProjectRow, "code" | "name">, query: string): boolean {
  const q = query.trim().toLowerCase();
  return !q || row.code.toLowerCase().includes(q) || row.name.toLowerCase().includes(q);
}

export function worstHealth(rows: ProjectRow[]): Rag | null {
  return rows.reduce<Rag | null>((worst, r) => (r.health && (!worst || ragRank[r.health] > ragRank[worst]) ? r.health : worst), null);
}

export interface ProjectGroup {
  key: string;
  rows: ProjectRow[];
  health: Rag | null;
  approvedBudget: number;
  lateMilestones: number;
}

export function groupProjects(rows: ProjectRow[], by: GroupBy): ProjectGroup[] {
  const map = new Map<string, ProjectRow[]>();
  for (const row of rows) {
    const key = row[by];
    map.set(key, [...(map.get(key) ?? []), row]);
  }
  return [...map.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([key, list]) => {
      const sorted = [...list].sort((a, b) => a.code.localeCompare(b.code));
      return {
        key,
        rows: sorted,
        health: worstHealth(sorted),
        approvedBudget: sorted.reduce((s, r) => s + r.approvedBudget, 0),
        lateMilestones: sorted.reduce((s, r) => s + r.lateMilestones, 0),
      };
    });
}

export function sortAttention(items: AttentionItem[]): AttentionItem[] {
  return [...items].sort((a, b) => a.order - b.order || a.severity - b.severity || a.projectCode.localeCompare(b.projectCode));
}
