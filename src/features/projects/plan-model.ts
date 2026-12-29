// shortcut: hand-written until ppm-api publishes openapi.json, then move to api-types.
// Progress (effort-weighted), phase roll-ups, variances and the budget outlook are computed by the API.

import type { MilestoneStatus } from "./model";

export type PlanStatus = "NOT_STARTED" | "DRAFT" | "BASELINED" | "REBASELINING";
export type TaskStatus = "NOT_STARTED" | "IN_PROGRESS" | "BLOCKED" | "DONE";
export type DeliveryMethod = "WATERFALL" | "AGILE" | "OPERATIONAL" | "CUSTOM";

export interface WbsRow {
  id: string;
  wbs: string;
  name: string;
  isPhase: boolean;
  assignee: string | null;
  plannedStart: string;
  plannedEnd: string;
  actualStart: string | null;
  actualEnd: string | null;
  effortDays: number;
  status: TaskStatus;
  // 0..1
  progress: number;
}

export interface PlanMilestone {
  id: string;
  name: string;
  targetDate: string;
  actualDate: string | null;
  status: MilestoneStatus;
  // positive = late, negative = days to go, null when achieved
  daysLate: number | null;
}

export interface ChangeEntry {
  id: string;
  kind: "BASELINE" | "CHANGE";
  method: DeliveryMethod | null;
  confirmedAt: string;
  whatChanged: string;
  reason: string;
  status: "RECORDED" | "CONFIRMED" | "SUPERSEDED";
}

export interface CostLine {
  id: string;
  category: string;
  description: string;
  recurring: boolean;
  from: string;
  to: string | null;
  amount: number;
}

export interface ProjectPlan {
  status: PlanStatus;
  method: DeliveryMethod | null;
  projectManager: string | null;
  businessCase: string;
  allocatedBudget: number;
  // approved delivery window, used by the baseline check
  approvedStart: string | null;
  approvedEnd: string | null;
  // choices for the add task form
  people: { id: string; name: string }[];
  costCenter: string | null;
  kpis: {
    progress: number;
    tasksDone: number;
    tasksTotal: number;
    tasksBlocked: number;
    milestonesAchieved: number;
    milestonesTotal: number;
    milestonesOverdue: number;
    // null without a baseline
    finishVarianceDays: number | null;
    forecastFinish: string | null;
    baselineFinish: string | null;
    overdueItems: number;
    budgetConsumed: number;
    spent: number;
    elapsed: number;
  };
  workStatus: Record<TaskStatus, number>;
  outlook: { estimateAtCompletion: number; actual: number; remaining: number; allocated: number; over: number };
  // month timeline bounds for the Gantt
  timeline: { start: string; end: string; today: string };
  wbs: WbsRow[];
  milestones: PlanMilestone[];
  sourcePhases: { id: string; name: string; order: number; start: string; end: string; milestone: boolean }[];
  changes: ChangeEntry[];
  costLines: CostLine[];
  costLinesTotal: number;
  sharedCostLines: { count: number; amount: number };
}
