import { financeChecks } from "./finance-quality";
import { pendingGate, reviewState, reviewStatus } from "./review-state";
import type { InboxRow } from "@/features/demands/model";
import type { IntakeData, SavedDraft } from "@/features/business-cases/model";
import type { Plan } from "@/features/business-cases/plan";

export const criteria = ["applications", "interfaces", "privacy", "technology", "security", "reuse"] as const;
export const results = ["fit", "conditional", "return"] as const;
export type Result = typeof results[number];
export type Check = { checked: boolean; note: string };
export type Assessment = {
  result: Result;
  comment: string;
  checks: Record<typeof criteria[number], Check>;
};
export type Decision = Assessment & { reviewer: string; at: number };
export type OwnerDecision = { result: "approved" | "returned"; reviewer: string; comment: string; at: number };
export type BoardDecision = Omit<OwnerDecision, "result"> & {
  result: OwnerDecision["result"] | "approvedWithConditions" | "rejected";
};
export interface Snapshot {
  round?: number;
  revision: number;
  form: IntakeData;
  plan: Plan;
  submittedAt: number;
  decision?: Decision;
  ownerDecision?: OwnerDecision;
  financeDecision?: OwnerDecision;
  boardDecision?: BoardDecision;
}

export function blankChecks() {
  return Object.fromEntries(criteria.map((key) => [key, { checked: false, note: "" }])) as Assessment["checks"];
}

export function invalidAssessment({ result, checks, comment }: Assessment) {
  if (result !== "fit" && !comment.trim()) return "reasonRequired";
  const open = criteria.filter((key) => !checks[key].checked);
  if (result === "fit" && open.length) return "checkAll";
  if (result === "conditional" && open.some((key) => !checks[key].note.trim())) return "missingNotes";
}

// The work left for the chosen result. Nothing left means invalidAssessment passes too.
export function missingWork({ result, checks, comment }: Assessment) {
  const open = criteria.filter((key) => !checks[key].checked);
  return {
    checks: result === "fit" ? open.length : 0,
    notes: result === "conditional" ? open.filter((key) => !checks[key].note.trim()).length : 0,
    comment: result !== "fit" && !comment.trim(),
  };
}

export function recordDecision(row: InboxRow, snapshot: Snapshot, decision: Decision, history: Snapshot[]): SavedDraft | undefined {
  if (reviewState(snapshot).current !== "architecture") return;
  if (row.status !== "InReview" || row.revision !== snapshot.revision || snapshot.decision || invalidAssessment(decision)) return;
  return {
    code: row.code, created: row.created, ...snapshot, decision: { ...decision, comment: decision.comment.trim() },
    submitted: true, history,
  };
}

export function createRevision(row: InboxRow, saved: SavedDraft): SavedDraft | undefined {
  if (row.code !== saved.code || row.status !== "Returned" || saved.revision !== row.revision ||
      !saved.plan || !saved.submitted || reviewStatus(saved) !== "Returned" || saved.submittedAt === undefined) return;
  const archived: Snapshot = {
    revision: row.revision, form: saved.form, plan: saved.plan,
    submittedAt: saved.submittedAt, decision: saved.decision, ownerDecision: saved.ownerDecision,
    financeDecision: saved.financeDecision, boardDecision: saved.boardDecision, round: saved.round,
  };
  return {
    code: row.code, created: row.created, revision: row.revision + 1,
    form: structuredClone(saved.form), plan: { ...structuredClone(saved.plan), simulated: false, lockedTotals: undefined, run: undefined },
    history: [...(saved.history ?? []), archived], submitted: false,
  };
}

export function pendingArchitecture(row: InboxRow, saved?: SavedDraft) {
  return pendingGate(row, saved) === "architecture";
}

export function pendingOwner(row: InboxRow, saved?: SavedDraft) {
  return pendingGate(row, saved) === "businessOwner";
}

export function recordOwnerDecision(row: InboxRow, saved: SavedDraft, decision: OwnerDecision): SavedDraft | undefined {
  if (!saved.submitted || saved.code !== row.code || saved.revision !== row.revision || !pendingOwner(row, saved)) return;
  const comment = decision.comment.trim();
  if (decision.result === "returned" && !comment) return;
  return { ...saved, ownerDecision: { ...decision, comment } };
}

export function pendingFinance(row: InboxRow, saved?: SavedDraft) {
  return pendingGate(row, saved) === "finance";
}

export function recordFinanceDecision(row: InboxRow, saved: SavedDraft, decision: OwnerDecision): SavedDraft | undefined {
  if (!pendingFinance(row, saved)) return;
  if (decision.result === "approved" && financeChecks(saved).some(check => !check.ok)) return;
  const comment = decision.comment.trim();
  if (decision.result === "returned" && !comment) return;
  return { ...saved, financeDecision: { ...decision, comment } };
}

export function pendingBoard(row: InboxRow, saved?: SavedDraft) {
  return pendingGate(row, saved) === "board";
}

export function recordBoardDecision(row: InboxRow, saved: SavedDraft, decision: BoardDecision): SavedDraft | undefined {
  const comment = decision.comment.trim();
  if (!pendingBoard(row, saved) || !comment) return;
  return { ...saved, boardDecision: { ...decision, comment } };
}
