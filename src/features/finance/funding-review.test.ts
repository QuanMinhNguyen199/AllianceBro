import { describe, expect, it } from "vitest";
import { fundingOverviewFixture } from "./fixtures";
import { applyDecisions, applyHandlings, fundingChecks, handlingValid, readDecisions, readHandlings, type FundingDecision, type FundingForm, type FundingReview } from "./funding-review";

const review = (over: Partial<FundingReview> = {}): FundingReview => ({
  projectId: "p-1",
  code: "PRJ-1",
  name: "Sample",
  plannedStart: null,
  plannedEnd: null,
  priority: null,
  board: { businessCase: "BC", withConditions: false, decidedOn: "2026-12-01", fundingRequested: null, currency: "EUR", rationale: null, conditions: null },
  cost: { resources: 60, oneOff: 40, sharedOneOff: null, total: 100 },
  remaining: 100,
  returned: false,
  defaultBucket: "CTC",
  defaultCostCenter: null,
  buckets: [
    { code: "CTC", name: "Change", fiscalYear: 2027, pool: 500, committed: 300 },
    { code: "NEW", name: "New", fiscalYear: null, pool: null, committed: 0 },
  ],
  costCenters: [],
  ...over,
});
const form = (over: Partial<FundingForm> = {}): FundingForm => ({ bucket: "CTC", costCenter: "", amount: 100, rationale: "", confirmed: true, ...over });

describe("fundingChecks", () => {
  it("allows GO when every check passes", () => {
    const c = fundingChecks(review(), form());
    expect(c).toMatchObject({ bucket: "ok", amount: "ok", pool: "ok", available: 200, match: "ok", confirmed: "ok", canGo: true, canReturn: false });
  });

  it("blocks GO above the pool but only warns when the pool is not set", () => {
    expect(fundingChecks(review(), form({ amount: 250, rationale: "top-up" })).canGo).toBe(false);
    const unset = fundingChecks(review(), form({ bucket: "NEW", amount: 250, rationale: "top-up" }));
    expect(unset.pool).toBe("warn");
    expect(unset.canGo).toBe(true);
  });

  it("needs a rationale when the amount differs from the Business Case cost", () => {
    expect(fundingChecks(review(), form({ amount: 90 })).canGo).toBe(false);
    expect(fundingChecks(review(), form({ amount: 90, rationale: "scope cut" })).canGo).toBe(true);
  });

  it("needs a positive amount, a bucket and the confirmation", () => {
    expect(fundingChecks(review(), form({ amount: 0 })).canGo).toBe(false);
    expect(fundingChecks(review(), form({ bucket: "" })).canGo).toBe(false);
    expect(fundingChecks(review(), form({ confirmed: false })).canGo).toBe(false);
  });

  it("lists Board conditions only when there are some", () => {
    expect(fundingChecks(review(), form()).conditions).toBeNull();
    const withConditions = review({ board: { ...review().board, withConditions: true, conditions: "Phase 2 needs review" } });
    expect(fundingChecks(withConditions, form({ confirmed: false })).conditions).toBe("fail");
  });

  it("allows Return only with a rationale and blocks everything once returned", () => {
    expect(fundingChecks(review(), form({ rationale: "bucket too small" })).canReturn).toBe(true);
    const done = fundingChecks(review({ returned: true }), form({ rationale: "again" }));
    expect(done).toMatchObject({ canGo: false, canReturn: false, returned: true });
  });
});

describe("applyDecisions", () => {
  const decision = (projectId: string, type: FundingDecision["type"]): FundingDecision => ({
    projectId,
    code: projectId.toUpperCase(),
    name: "Name",
    type,
    at: "2026-12-25T03:00:00Z",
    bucket: type === "GO" ? "CTC" : null,
    costCenter: null,
    amount: type === "GO" ? 1000 : null,
    rationale: type === "RETURNED" ? "Too small" : "",
  });

  it("removes funded projects, marks returned ones and adds history rows first", () => {
    const base = fundingOverviewFixture;
    const [first, second] = base.queue;
    const result = applyDecisions(base, [decision(first.projectId, "GO"), decision(second.projectId, "RETURNED")], "An");
    expect(result.queue.some((q) => q.projectId === first.projectId)).toBe(false);
    expect(result.queue.find((q) => q.projectId === second.projectId)?.status).toBe("RETURNED");
    expect(result.history.slice(0, 2).map((h) => h.decision)).toEqual(["GO", "RETURNED"]);
    expect(result.summary.returnedCount).toBe(result.queue.filter((q) => q.status === "RETURNED").length);
  });

  it("returns the overview unchanged without decisions", () => {
    expect(applyDecisions(fundingOverviewFixture, [], null)).toBe(fundingOverviewFixture);
  });
});

describe("readDecisions", () => {
  it("ignores broken or unexpected storage", () => {
    expect(readDecisions(null)).toEqual([]);
    expect(readDecisions("{oops")).toEqual([]);
    expect(readDecisions('[{"projectId":"p","type":"GO"},{"x":1}]')).toHaveLength(1);
  });
});

describe("stopped project handling", () => {
  it("requires a receiving bucket only when moving the budget", () => {
    expect(handlingValid("RETURN_TO_FINANCE", null)).toBe(true);
    expect(handlingValid("MOVE_TO_BUCKET", null)).toBe(false);
    expect(handlingValid("MOVE_TO_BUCKET", "INNO")).toBe(true);
  });

  it("applies saved handlings to unhandled projects only", () => {
    const [open, done] = fundingOverviewFixture.stopped;
    const result = applyHandlings(fundingOverviewFixture, [
      { projectId: open.projectId, handling: "KEEP_IN_SHARED_FUND", targetBucket: null, at: "2026-12-25" },
      { projectId: done.projectId, handling: "RETURN_TO_FINANCE", targetBucket: null, at: "2026-12-25" },
    ]);
    expect(result.stopped[0].handling).toBe("KEEP_IN_SHARED_FUND");
    expect(result.stopped[1].handling).toBe(done.handling);
  });

  it("ignores broken storage", () => {
    expect(readHandlings("[1, {\"projectId\":\"p\",\"handling\":\"RETURN_TO_FINANCE\"}]")).toHaveLength(1);
    expect(readHandlings("nope")).toEqual([]);
  });
});
