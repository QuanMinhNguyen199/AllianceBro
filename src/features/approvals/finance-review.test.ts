import { financeChecks } from "./finance-quality";
import { reviewQueue } from "./review-queue";
import { describe, expect, it } from "vitest";
import { buildDemoDemands } from "@/features/demands/demo";
import { latestRows } from "@/features/demands/model";
import { mergeDrafts, readDrafts } from "@/features/business-cases/model";
import { financeDemo, financeHistory } from "./finance-demo";
import { createRevision, pendingFinance, recordFinanceDecision } from "./workflow";

const { demands, drafts } = financeDemo(buildDemoDemands(), []);
const saved = drafts[0];
const row = latestRows(demands).find((r) => r.code === saved.code)!;
const approve = { result: "approved" as const, reviewer: "QA", at: Date.now(), comment: "" };

describe("IT Finance review", () => {
  it("seeds the two queues without duplicating cases", () => {
    expect(demands).toHaveLength(40);
    expect(latestRows(demands).filter((r) => pendingFinance(r, drafts.find((d) => d.code === r.code)))).toHaveLength(2);
    expect(new Set(financeHistory.map((h) => [h.code, h.revision, h.round].join(":"))).size).toBe(20);
  });
  it("preserves historical decisions even if the current quality checks fail", () => {
    const failed = (item: Parameters<typeof financeChecks>[0]) => financeChecks(item).filter(c => !c.ok).map(c => c.key);
    expect(failed(saved)).toEqual(["upToDate"]);
    expect(failed(financeHistory[0])).toEqual(["upToDate", "matchesPlan"]);
    expect(financeHistory[0].financeDecision?.result).toBe("approved");
    expect(failed(drafts[1])).toEqual([]);
  });
  it("requires Gate 1 approval and blocks stale or repeated decisions", () => {
    expect(recordFinanceDecision(row, { ...saved, ownerDecision: undefined }, approve)).toBeUndefined();
    expect(recordFinanceDecision({ ...row, revision: 8 }, saved, approve)).toBeUndefined();
    expect(recordFinanceDecision(row, saved, approve)).toBeUndefined();
    const valid = drafts.find(d => d.code === "BC-CLM-02")!;
    const validRow = latestRows(demands).find(r => r.code === valid.code)!;
    const next = recordFinanceDecision(validRow, valid, approve)!;
    expect(next.ownerDecision).toEqual(valid.ownerDecision);
    expect(recordFinanceDecision(validRow, next, approve)).toBeUndefined();
    expect(pendingFinance(validRow, readDrafts(JSON.stringify([next]))[0])).toBe(false);
  });
  it("requires a reason and keeps the decision with the returned version", () => {
    const back = { ...approve, result: "returned" as const };
    expect(recordFinanceDecision(row, saved, back)).toBeUndefined();
    const next = recordFinanceDecision(row, saved, { ...back, comment: "  Cost breakdown  " })!;
    const returned = latestRows(mergeDrafts(demands, [next])).find((r) => r.code === row.code)!;
    expect(returned.status).toBe("Returned");
    const stored = readDrafts(JSON.stringify([next]));
    const queue = reviewQueue("finance", mergeDrafts(demands, stored), stored);
    expect(queue.waiting.some(task => task.code === saved.code)).toBe(false);
    const reviewed = queue.reviewed.find(task => task.code === saved.code)!;
    expect(reviewed.ownerDecision).toEqual(saved.ownerDecision);
    expect(reviewed.financeDecision).toEqual({ ...back, comment: "Cost breakdown" });
    expect(reviewed.boardDecision).toBeUndefined();
    expect(financeChecks(reviewed).filter(check => !check.ok).map(check => check.key)).toEqual(["upToDate"]);
    expect(recordFinanceDecision(returned, next, approve)).toBeUndefined();
    const draft = createRevision(returned, next)!;
    expect(draft.history?.[0].financeDecision?.comment).toBe("Cost breakdown");
    expect(draft.history?.[0].round).toBe(2);
    expect(draft.financeDecision).toBeUndefined();
  });
});

it("invalidates submitted results after edits without checking case IDs", () => {
  const draft = drafts[1];
  const plan = draft.plan!;
  const failed = (change: Partial<typeof plan>) =>
    financeChecks({ ...draft, code: "OTHER", plan: { ...plan, ...change } }).filter(c => !c.ok).map(c => c.key);
  expect(failed({})).toEqual([]);
  expect(failed({ resources: plan.resources.map(r => ({ ...r, effort: "999" })) })).toEqual(["upToDate", "matchesPlan"]);
  expect(failed({ horizon: { start: 2030, end: 2030 } })).toContain("period");
  expect(failed({ costs: plan.costs.map(c => ({ ...c, currency: "USD" })) })).toContain("caseCurrency");
  expect(failed({ run: undefined })).toContain("runExists");
});
