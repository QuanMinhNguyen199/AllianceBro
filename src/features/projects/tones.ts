import type { StatusTone } from "@/components/shared/display/status-badge";
import type { IndicatorScore, MilestoneStatus, Phase, Rag } from "./model";
import type { TaskStatus } from "./plan-model";

export const ragTone: Record<Rag, StatusTone> = { RED: "danger", AMBER: "warning", GREEN: "success" };

export const milestoneTone: Record<MilestoneStatus, StatusTone> = {
  PLANNED: "neutral",
  AT_RISK: "warning",
  MISSED: "danger",
  OVERDUE: "danger",
  ACHIEVED: "success",
};

export const phaseTone: Record<Phase, StatusTone> = {
  AWAITING_KICKOFF: "info",
  PLANNING: "info",
  INITIATING: "info",
  EXECUTING: "review",
  CLOSING: "review",
  DEFERRED: "warning",
  STOPPED: "danger",
  CLOSED: "neutral",
};

export const taskTone: Record<TaskStatus, StatusTone> = { NOT_STARTED: "info", IN_PROGRESS: "warning", BLOCKED: "danger", DONE: "success" };

// Indicator scale 0..3 has four levels; orange and yellow both use the warning tone with different labels.
export const scoreTone: Record<IndicatorScore, StatusTone> = { 0: "success", 1: "warning", 2: "warning", 3: "danger" };
