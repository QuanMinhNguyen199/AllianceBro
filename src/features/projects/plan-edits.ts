// shortcut: hand-written until ppm-api publishes the plan write endpoints. The API owns the checks;
// these mirror them so the demo answers the same way.

import type { DeliveryMethod, PlanStatus, ProjectPlan } from "./plan-model";

export type PlanSource = "TEMPLATE" | "BUSINESS_CASE" | "BLANK";

export interface TaskInput {
  phaseId: string;
  name: string;
  assigneeId: string;
  start: string;
  end: string;
  effortDays: number;
}

export interface MilestoneInput {
  phaseId: string;
  name: string;
  targetDate: string;
}

export type PlanChange =
  | { kind: "SETUP"; method: DeliveryMethod; source: PlanSource; at: string }
  | { kind: "TASK"; id: string; input: TaskInput; reason: string; at: string }
  | { kind: "MILESTONE"; id: string; input: MilestoneInput; reason: string; at: string }
  | { kind: "REBASELINE"; at: string }
  | { kind: "BASELINE"; note: string; at: string };

export const isBaselined = (status: PlanStatus) => status === "BASELINED" || status === "REBASELINING";

export type ItemError = "taskFields" | "milestoneFields" | "endBeforeStart" | "reason";

export function validateTask(input: TaskInput, status: PlanStatus, reason: string): ItemError | null {
  if (!input.name.trim() || !input.phaseId || !input.start || !input.end) return "taskFields";
  if (input.end < input.start) return "endBeforeStart";
  return isBaselined(status) && !reason.trim() ? "reason" : null;
}

export function validateMilestone(input: MilestoneInput, status: PlanStatus, reason: string): ItemError | null {
  if (!input.name.trim() || !input.phaseId || !input.targetDate) return "milestoneFields";
  return isBaselined(status) && !reason.trim() ? "reason" : null;
}

export type BaselineBlock =
  { kind: "noTasks" } | { kind: "noAssignee"; count: number } | { kind: "pastEnd"; days: number; tolerance: number; approvedEnd: string } | { kind: "note" };

const DAY = 86_400_000;
const days = (from: string, to: string) => Math.round((Date.parse(to) - Date.parse(from)) / DAY);

// Every task needs an assignee, and the plan may end at most 10% of the approved duration after the approved end.
export function baselineBlock(plan: ProjectPlan, note: string): BaselineBlock | null {
  const tasks = plan.wbs.filter((w) => !w.isPhase);
  if (!tasks.length) return { kind: "noTasks" };
  const noWho = tasks.filter((w) => !w.assignee).length;
  if (noWho) return { kind: "noAssignee", count: noWho };
  if (plan.approvedEnd) {
    const end = tasks.reduce((max, w) => (w.plannedEnd > max ? w.plannedEnd : max), tasks[0].plannedEnd);
    const tolerance = Math.ceil(0.1 * Math.max(1, days(plan.approvedStart ?? plan.approvedEnd, plan.approvedEnd)));
    const late = days(plan.approvedEnd, end);
    if (late > tolerance) return { kind: "pastEnd", days: late, tolerance, approvedEnd: plan.approvedEnd };
  }
  return note.trim() ? null : { kind: "note" };
}

export function readPlanChanges(raw: string | null): Record<string, PlanChange[]> {
  if (!raw) return {};
  try {
    const data: unknown = JSON.parse(raw);
    if (!data || typeof data !== "object" || Array.isArray(data)) return {};
    return Object.fromEntries(
      Object.entries(data as Record<string, unknown>)
        .filter(([, v]) => Array.isArray(v))
        .map(([k, v]) => [k, (v as PlanChange[]).filter((c) => !!c && typeof c === "object" && "kind" in c)]),
    );
  } catch {
    return {};
  }
}
