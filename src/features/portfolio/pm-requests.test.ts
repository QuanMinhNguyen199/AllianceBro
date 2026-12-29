import { describe, expect, it } from "vitest";
import type { BudgetChangeRecord } from "@/features/projects/budget-change";
import type { ClosureRecord } from "@/features/projects/lifecycle-model";
import { closureKey, fromProjectRequests, pmOutcomes } from "./pm-requests";

const change: BudgetChangeRecord = { id: "b1", code: "PRJ-103", amount: 30000, reason: "Môi trường tạm", issueKey: "PRJ-103-I01", fromCode: "PRJ-104", at: "2026-12-25T08:00:00Z" };
const closure: ClosureRecord = { code: "PRJ-106", reason: "COMPLETED", lessons: "Chốt mẫu sớm", handover: "", at: "2026-12-24T08:00:00Z" };

describe("fromProjectRequests", () => {
  it("turns PM requests into waiting governance requests", () => {
    const [bc, cl] = fromProjectRequests([change], [closure]);
    expect(bc).toMatchObject({ id: "pm-bc-b1", type: "BUDGET_CHANGE", projectCode: "PRJ-103", amount: 30000, budgetAfter: 910000 + 30000, requestKey: "PRJ-103-I01" });
    expect(bc.type === "BUDGET_CHANGE" && bc.reason).toContain("PRJ-104");
    expect(cl).toMatchObject({ type: "CLOSURE", projectCode: "PRJ-106", handover: null, lessonsLearned: "Chốt mẫu sớm" });
  });
});

describe("pmOutcomes", () => {
  it("maps decisions back to the PM records", () => {
    const [bc, cl] = fromProjectRequests([change], [closure]);
    const outcomes = pmOutcomes([change], [closure], [
      { requestId: bc.id, approved: true, comment: "", at: "x" },
      { requestId: cl.id, approved: false, comment: "Thiếu bàn giao", at: "x" },
    ]);
    expect(outcomes.budget).toEqual({ b1: { approved: true, comment: "" } });
    expect(outcomes.closures[closureKey(closure)]).toEqual({ approved: false, comment: "Thiếu bàn giao" });
  });
});
