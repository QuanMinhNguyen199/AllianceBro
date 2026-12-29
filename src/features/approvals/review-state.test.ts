import { expect, it } from "vitest";
import { latestRows } from "@/features/demands/model";
import { buildDemoDemands } from "@/features/demands/demo";
import { mergeDrafts, readDrafts, type SavedDraft } from "@/features/business-cases/model";
import { dueDate, submission } from "./demo";
import { pendingReviewTask, reviewCases, reviewDate, reviewQueue, type Gate } from "./review-queue";
import { pendingGate, reviewState, reviewTiming } from "./review-state";
import { blankChecks, criteria, createRevision, recordDecision, recordOwnerDecision, recordFinanceDecision, recordBoardDecision } from "./workflow";

const initial = buildDemoDemands().filter((item) => item.code === "DM-034");
const row = latestRows(initial)[0];
const snapshot = submission(row);
const approval = { at: Date.now(), reviewer: "QA", result: "approved" as const, comment: "Reviewed" };
const checks = blankChecks();
for (const key of criteria) checks[key].checked = true;

function verify(saved: SavedDraft, expected?: Gate) {
  const drafts = readDrafts(JSON.stringify([saved]));
  const rows = mergeDrafts(initial, drafts);
  const queues = (["architecture", "owner", "finance", "board"] as const)
    .filter((gate) => reviewQueue(gate, rows, drafts).waiting.length);
  expect(queues).toEqual(expected ? [expected] : []);
  expect(reviewCases(rows, drafts)[0].current).toBe(expected === "owner" ? "businessOwner" : expected);
  return latestRows(rows)[0];
}

it.each([true, false])("keeps exactly one active queue through approval (skip architecture = %s)", (skipArchitecture) => {
  const plan = { ...snapshot.plan, skipArchitecture };
  let saved: SavedDraft = { ...snapshot, plan, code: row.code, created: row.created, submitted: true };
  if (!skipArchitecture) {
    verify(saved, "architecture");
    saved = recordDecision(row, snapshot, { ...approval, result: "fit", checks }, [])!;
  }
  verify(saved, "owner");
  saved = recordOwnerDecision(row, saved, approval)!;
  verify(saved, "finance");
  saved = recordFinanceDecision(row, saved, approval)!;
  verify(saved, "board");
  saved = recordBoardDecision(row, saved, { ...approval, result: "approvedWithConditions" })!;
  expect(verify(saved).status).toBe("Validated");
  expect(reviewState(saved).count).toBe(skipArchitecture ? 3 : 4);
  expect(reviewQueue("board", mergeDrafts(initial, [saved]), [saved]).reviewed[0].boardDecision?.comment).toBe("Reviewed");
});

it("archives returned gate decisions without leaking them into a new submission", () => {
  const architecture = recordDecision(row, snapshot, { ...approval, result: "fit", checks }, [])!;
  const owner = recordOwnerDecision(row, architecture, approval)!;
  const finance = recordFinanceDecision(row, owner, { ...approval, result: "returned" })!;
  const returned = verify(finance);
  const revision = createRevision(returned, finance)!;
  verify(revision);
  const next = { ...revision, submitted: true, submittedAt: Date.now() };
  verify(next, "architecture");
  const rows = mergeDrafts(initial, [next]);
  for (const gate of ["architecture", "owner", "finance"] as const) {
    expect(reviewQueue(gate, rows, [next]).reviewed.map((item) => item.revision)).toEqual([1]);
  }
  expect(pendingGate(latestRows(rows)[0], finance)).toBeUndefined();
});

it("blocks out-of-sequence decisions", () => {
  const broken = { ...snapshot, code: row.code, created: row.created, submitted: true, financeDecision: approval };
  expect(pendingGate(row, broken)).toBeUndefined();
  expect(recordBoardDecision(row, broken, approval)).toBeUndefined();
});

it("uses the start of each pending task for the current version only", () => {
  const saved = { ...snapshot, code: row.code, created: row.created, submitted: true, submittedAt: 100 };
  expect(pendingReviewTask(row, saved)).toMatchObject({ stage: "architecture", createdAt: 100 });
  const skip = { ...saved, plan: { ...saved.plan, skipArchitecture: true } };
  expect(pendingReviewTask(row, skip)).toMatchObject({ stage: "businessOwner", createdAt: 100 });
  const owner = { ...saved, decision: { ...approval, result: "fit" as const, checks, at: 200 } };
  expect(pendingReviewTask(row, owner)).toMatchObject({ stage: "businessOwner", createdAt: 200 });
  const finance = { ...owner, ownerDecision: { ...approval, at: 300 } };
  expect(pendingReviewTask(row, finance)).toMatchObject({ stage: "finance", createdAt: 300 });
  const board = { ...finance, financeDecision: { ...approval, at: 400 } };
  expect(pendingReviewTask(row, board)).toMatchObject({ stage: "board", createdAt: 400 });
  expect(pendingReviewTask(row, { ...board, boardDecision: approval })).toBeUndefined();
  expect(pendingReviewTask(row, { ...saved, revision: row.revision + 1 })).toBeUndefined();
  expect(pendingReviewTask(row, { ...saved, code: "other" })).toBeUndefined();
  expect(pendingReviewTask(row, { ...saved, submitted: false })).toBeUndefined();
  expect(pendingReviewTask(row, { ...saved, submittedAt: undefined })).toBeUndefined();
  expect(pendingReviewTask(row)).toBeUndefined();
  expect(pendingReviewTask({ ...row, status: "Draft" }, saved)).toBeUndefined();
});

it("shares the example task dates with the approval queue", () => {
  const example = { ...row, code: "DEM-261224-TEST01", revision: 3 };
  expect(pendingReviewTask(example)?.createdAt).toBe(Date.UTC(2026, 11, 24, 5));
  const saved = { ...submission(example), code: example.code, created: row.created, submitted: true,
    decision: { ...approval, result: "fit" as const, checks, at: Date.UTC(2026, 11, 25) } };
  const queue = reviewQueue("owner", [{ ...example, versions: [example] }], [saved]);
  expect(pendingReviewTask(example, saved)?.dueAt).toBe(Date.UTC(2026, 11, 30));
  expect(queue.waiting[0].dueAt).toBe(pendingReviewTask(example, saved)?.dueAt);
});

it("counts whole days from task creation and escalates only from the deadline", () => {
  const day = 86_400_000;
  const task = { createdAt: day, dueAt: 6 * day };
  expect(reviewTiming(task, 0)).toBeUndefined();
  expect(reviewTiming({ createdAt: day }, 10 * day)).toEqual({ waitingDays: 9, tone: "muted" });
  expect(reviewTiming(task, 6 * day)).toEqual({ waitingDays: 5, tone: "muted" });
  expect(reviewTiming(task, 6 * day + 1)).toEqual({ waitingDays: 5, tone: "warning" });
  expect(reviewTiming(task, 9 * day - 1)).toEqual({ waitingDays: 7, tone: "warning" });
  expect(reviewTiming(task, 9 * day)).toEqual({ waitingDays: 8, tone: "danger" });
});

it("uses the deadline for waiting requests and the corresponding decision time for each reviewed gate", () => {
  const item = {
    ...snapshot, code: row.code, submittedAt: 1000, dueAt: 9000,
    decision: { ...approval, result: "fit" as const, checks, at: 2000 },
    ownerDecision: { ...approval, at: 3000 },
    financeDecision: { ...approval, at: 4000 },
    boardDecision: { ...approval, at: 5000 },
  };
  const gates = ["architecture", "owner", "finance", "board"] as const;
  expect(gates.map(gate => reviewDate(gate, item, false))).toEqual([9000, 9000, 9000, 9000]);
  expect(gates.map(gate => reviewDate(gate, item, true))).toEqual([2000, 3000, 4000, 5000]);
  const automatic = { ...item, dueAt: undefined };
  expect(gates.map(gate => reviewDate(gate, automatic, false))).toEqual(
    [1000, 2000, 3000, 4000].map(at => dueDate(at).getTime()),
  );
});
