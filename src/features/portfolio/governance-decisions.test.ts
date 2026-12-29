import { describe, expect, it } from "vitest";
import { demoBudgetChanges } from "./budget-change-demo";
import { applyGovernanceDecisions, readGovernanceDecisions, validateGovernanceDecision } from "./governance-decisions";

describe("validateGovernanceDecision", () => {
  it("needs a comment only to reject", () => {
    expect(validateGovernanceDecision(true, "")).toBeNull();
    expect(validateGovernanceDecision(false, " ")).toBe("comment");
    expect(validateGovernanceDecision(false, "Thiếu căn cứ")).toBeNull();
  });
});

describe("applyGovernanceDecisions", () => {
  it("moves decided requests to the decided list", () => {
    const queue = applyGovernanceDecisions(demoBudgetChanges, [
      { requestId: "g1", approved: true, comment: "", at: "2026-12-25T09:00:00Z" },
      { requestId: "g2", approved: false, comment: "Còn hạng mục chưa bàn giao", at: "2026-12-25T09:05:00Z" },
    ]);
    expect(queue.waiting.map((r) => r.id)).toEqual(["g3"]);
    expect(queue.decided[0]).toMatchObject({ type: "BUDGET_CHANGE", projectCode: "PRJ-103", approved: true, amount: 45000, decidedAt: "2026-12-25", comment: null });
    expect(queue.decided[1]).toMatchObject({ type: "CLOSURE", approved: false, amount: null, comment: "Còn hạng mục chưa bàn giao" });
  });
});

describe("readGovernanceDecisions", () => {
  it("ignores broken storage", () => {
    expect(readGovernanceDecisions("nope")).toEqual([]);
    expect(readGovernanceDecisions('[{"requestId":"g1","approved":true},{"x":1}]')).toHaveLength(1);
  });
});
