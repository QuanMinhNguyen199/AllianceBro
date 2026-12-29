import type { InboxRow, Status } from "@/features/demands/model";
import type { SavedDraft } from "@/features/business-cases/model";
import type { Snapshot } from "./workflow";
import { approvalRoute } from "./route-demo";

type Review = Partial<Pick<Snapshot, "plan" | "decision" | "ownerDecision" | "financeDecision" | "boardDecision">>;

export function reviewStatus(review: Review): Status {
  const board = review.boardDecision?.result;
  if (review.decision?.result === "return" || review.ownerDecision?.result === "returned" ||
      review.financeDecision?.result === "returned" || board === "returned") return "Returned";
  if (board === "rejected") return "Rejected";
  if (board === "approved" || board === "approvedWithConditions") return "Validated";
  return "InReview";
}

export function reviewState(review: Review) {
  const decisions = {
    architecture: review.decision, businessOwner: review.ownerDecision,
    finance: review.financeDecision, board: review.boardDecision,
  };
  const stages = approvalRoute(review.plan ?? {}).map(({ gate }) => {
    const decision = decisions[gate];
    const stopped = decision?.result === "returned" || decision?.result === "return" || decision?.result === "rejected";
    return { gate, decision, stopped, approved: !!decision && !stopped };
  });
  const status = reviewStatus(review);
  const firstOpen = stages.findIndex((stage) => !stage.approved);
  const count = firstOpen < 0 ? stages.length : firstOpen;
  const inconsistent = stages.slice(count + 1).some((stage) => stage.decision) ||
    (!!review.plan?.skipArchitecture && !!review.decision);
  const current = status === "InReview" && !inconsistent ? stages[count]?.gate : undefined;
  return { stages, count, current, status };
}

export function pendingGate(row: InboxRow, saved?: SavedDraft) {
  if (row.status !== "InReview") return;
  if (saved && (!saved.submitted || saved.code !== row.code ||
      (saved.revision !== undefined && saved.revision !== row.revision))) return;
  return reviewState(saved ?? {}).current;
}

const day = 86_400_000;

export function reviewTiming(task: { createdAt: number; dueAt?: number }, now: number) {
  if (!Number.isFinite(task.createdAt) || task.createdAt > now) return;
  const waitingDays = Math.floor((now - task.createdAt) / day);
  const overdue = task.dueAt == null ? 0 : now - task.dueAt;
  const tone = overdue >= 3 * day ? "danger" : overdue > 0 ? "warning" : "muted";
  return { waitingDays, tone } as const;
}
