import { submission } from "@/features/approvals/demo";
import { pendingReviewTask } from "@/features/approvals/review-queue";
import { reviewState, reviewTiming } from "@/features/approvals/review-state";
import { demoForm } from "@/features/business-cases/demo";
import { steps, type SavedDraft } from "@/features/business-cases/model";
import { emptyPlan, readiness, readyToSubmit, type Step } from "@/features/business-cases/plan";
import type { InboxRow } from "./model";

type Stage = NonNullable<ReturnType<typeof pendingReviewTask>>["stage"];
export type NextStep =
  | { kind: "draft"; missing: Step[]; total: number }
  | { kind: "ready" }
  | { kind: "review"; stage: Stage; waitingDays: number; overdueDays?: number; tone: "muted" | "warning" | "danger" }
  | { kind: "returned"; stage?: Stage; comment?: string };

const day = 86_400_000;
const inputSteps = steps.filter((step) => step !== "review");

export function nextStep(row: InboxRow, saved: SavedDraft | undefined, now: number): NextStep | undefined {
  if (row.status === "Draft") {
    const form = saved?.form ?? demoForm(row);
    const plan = saved?.plan ?? emptyPlan;
    if (readyToSubmit(form, plan)) return { kind: "ready" };
    const checks = readiness(form, plan);
    // A currency without a budget rate blocks the simulation, so it is reported there.
    const missing = inputSteps.filter((step) => !checks[step] || (step === "simulation" && !checks.fx));
    return { kind: "draft", missing, total: inputSteps.length };
  }
  if (row.status === "InReview") {
    const task = pendingReviewTask(row, saved);
    const timing = task && reviewTiming(task, now);
    if (!task || !timing) return;
    const overdueDays = now > task.dueAt ? Math.floor((now - task.dueAt) / day) : undefined;
    return { kind: "review", stage: task.stage, ...timing, overdueDays };
  }
  if (row.status === "Returned") {
    const stopped = saved && reviewState(submission(row, saved)).stages.find((stage) => stage.stopped);
    return { kind: "returned", stage: stopped?.gate, comment: stopped?.decision?.comment || undefined };
  }
}

// Returned first, then the longest overdue review, then drafts that only need sending.
export function attentionRows(rows: InboxRow[], drafts: Map<string, SavedDraft>, now: number): InboxRow[] {
  const rank = (step: NextStep) => step.kind === "returned" ? 0 : step.kind === "review" ? 1 : 2;
  const overdue = (step: NextStep) => step.kind === "review" ? step.overdueDays ?? 0 : 0;
  return rows.flatMap((row) => {
    const step = nextStep(row, drafts.get(row.code), now);
    const urgent = step && (step.kind === "returned" || step.kind === "ready" || (step.kind === "review" && step.overdueDays !== undefined));
    return urgent ? [{ row, step }] : [];
  }).sort((a, b) => rank(a.step) - rank(b.step) || overdue(b.step) - overdue(a.step)).map((item) => item.row);
}
