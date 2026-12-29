import type { SavedDraft } from "@/features/business-cases/model";
import { latestRows, type Demand, type InboxRow } from "@/features/demands/model";
import { demoSubmittedAt, dueDate, submission } from "./demo";
import { pendingGate } from "./review-state";
import type { Snapshot } from "./workflow";

export type ReviewRequest = Snapshot & { code: string; dueAt?: number };
export const requestKey = (item: Pick<ReviewRequest, "code" | "revision" | "round">) => [item.code, item.revision, item.round ?? 1].join(":");

export const gates = {
  architecture: { stage: "architecture", field: "decision", permission: "architecture.review" },
  owner: { stage: "businessOwner", field: "ownerDecision", permission: "owner.approve" },
  finance: { stage: "finance", field: "financeDecision", permission: "finance.review" },
  board: { stage: "board", field: "boardDecision", permission: "board.decide" },
} as const;
export type Gate = keyof typeof gates;

export function reviewDate(gate: Gate, item: ReviewRequest, history: boolean): number {
  const decision = item[gates[gate].field];
  if (history && decision) return decision.at;
  if (item.dueAt !== undefined) return item.dueAt;

  const entered = gate === "board" ? item.financeDecision?.at
    : gate === "finance" ? item.ownerDecision?.at
    : gate === "owner" ? item.decision?.at
    : undefined;
  return dueDate(entered ?? item.submittedAt).getTime();
}

// In the demo, a pending task opens on submission or when the preceding gate approves.
export function pendingReviewTask(row: InboxRow, saved?: SavedDraft) {
  const stage = pendingGate(row, saved);
  if (!stage || (saved && saved.revision !== row.revision)) return;

  const submittedAt = saved ? saved.submittedAt : demoSubmittedAt(row);
  const createdAt = stage === "board" ? saved?.financeDecision?.at
    : stage === "finance" ? saved?.ownerDecision?.at
    : stage === "businessOwner" && !saved?.plan?.skipArchitecture ? saved?.decision?.at
    : submittedAt;
  if (createdAt == null || !Number.isFinite(createdAt)) return;
  const dueAt = demoDueAt(stage, { ...row, round: saved?.round }) ?? dueDate(createdAt).getTime();
  return { stage, createdAt, dueAt };
}

function demoDueAt(stage: typeof gates[Gate]["stage"], item: Pick<ReviewRequest, "code" | "revision" | "round">) {
  if (stage === "businessOwner" && requestKey(item) === "DEM-261224-TEST01:3:1") return Date.UTC(2026, 11, 30);
}

export function reviewCases(rows: Demand[], drafts: SavedDraft[] = []) {
  const byCode = new Map(drafts.map((draft) => [draft.code, draft]));
  return latestRows(rows).map((row) => {
    const saved = byCode.get(row.code);
    return { row, saved, current: pendingGate(row, saved) };
  });
}

export function reviewQueue(gate: Gate, rows: Demand[], drafts?: SavedDraft[], examples: ReviewRequest[] = []) {
  const { stage, field } = gates[gate];
  const waiting: ReviewRequest[] = [];
  const reviewed: ReviewRequest[] = [];
  for (const { row, saved, current } of reviewCases(rows, drafts)) {
    if (current === stage || saved?.[field]) {
      const item: ReviewRequest = { ...submission(row, saved), code: row.code };
      const dueAt = demoDueAt(stage, item);
      if (dueAt !== undefined) item.dueAt = dueAt;
      if (current === stage) waiting.push(item);
      if (item[field]) reviewed.push(item);
    }
    for (const version of saved?.history ?? []) {
      if (version[field]) reviewed.push({ ...version, code: row.code });
    }
  }
  const recorded = new Set([...waiting, ...reviewed].map(requestKey));
  reviewed.push(...examples.filter((entry) => !recorded.has(requestKey(entry))));
  return { waiting, reviewed };
}
