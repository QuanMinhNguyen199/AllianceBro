import { describe, expect, it } from "vitest";
import { financeDemo } from "@/features/approvals/finance-demo";
import { reviewCases } from "@/features/approvals/review-queue";
import { recordBoardDecision, recordFinanceDecision } from "@/features/approvals/workflow";
import { mergeDrafts, readDrafts, type SavedDraft } from "@/features/business-cases/model";
import { buildDemoDemands } from "@/features/demands/demo";
import { latestRows } from "@/features/demands/model";
import { buildFundingQueue } from "./board-funding";
import { fundingOverviewFixture } from "./fixtures";
import { fundingChecks, readDecisions, type FundingDecision } from "./funding-review";

const { demands, drafts } = financeDemo(buildDemoDemands(), []);
const draft = drafts.find(item => item.code === "BC-CLM-02")!;
const row = latestRows(demands).find(item => item.code === draft.code)!;
const approval = { result: "approved" as const, at: Date.UTC(2026, 11, 28), reviewer: "QA", comment: "Approved for pilot" };
const ready = recordFinanceDecision(row, draft, approval)!;
const approved = recordBoardDecision(row, ready, approval)!;
const base = fundingOverviewFixture.summary.awaitingCount;

function load(item: SavedDraft, decisions: FundingDecision[] = []) {
  const saved = readDrafts(JSON.stringify([item]));
  const cases = reviewCases(mergeDrafts(demands, saved), saved);
  return buildFundingQueue(cases, readDecisions(JSON.stringify(decisions)), "QA");
}

function decision(projectId: string, type: FundingDecision["type"]): FundingDecision {
  return { projectId, type, code: row.code, name: row.name, at: new Date(approval.at).toISOString(),
    amount: type === "GO" ? 24000 : null, bucket: "CTC", costCenter: null, rationale: "Test" };
}

describe("Board projects in funding", () => {
  it("adds only approved projects and restores the same review after reload", () => {
    expect(load(ready).overview.summary.awaitingCount).toBe(base);
    const state = load(approved);
    const project = state.overview.queue.find(p => p.code === row.code)!;
    expect(state.overview.summary.awaitingCount).toBe(base + 1);
    expect(project).toMatchObject({ name: row.name, status: "AWAITING", businessCaseCost: 24000 });
    expect(load(approved).getReview(project.projectId)).toMatchObject({
      code: row.code, remaining: 24000, plannedStart: approved.plan!.projects[0].start,
      board: { businessCase: expect.stringContaining(row.code), rationale: approval.comment, currency: "EUR" },
    });
    expect(state.getReview("p-101")?.code).toBe("PRJ-101");
    expect(state.getReview("unknown")).toBeNull();
    expect(load(approved).overview.queue).toEqual(state.overview.queue);
  });

  it.each(["returned", "rejected"] as const)("excludes a %s Board decision", result => {
    const item = recordBoardDecision(row, ready, { ...approval, result })!;
    expect(load(item).overview.queue).toEqual(fundingOverviewFixture.queue);
  });

  it("keeps conditions and handles a funding return separately from a Board return", () => {
    const item = recordBoardDecision(row, ready, { ...approval, result: "approvedWithConditions" })!;
    const state = load(item);
    const project = state.overview.queue[0];
    expect(project.status).toBe("AWAITING_CONDITIONS");
    expect(state.getReview(project.projectId)?.board.conditions).toBe(approval.comment);
    const returned = load(item, [decision(project.projectId, "RETURNED")]);
    expect(returned.overview.summary.awaitingCount).toBe(base);
    expect(returned.getReview(project.projectId)?.returned).toBe(true);
  });

  it("funds each project independently without duplicating the case total or reusing a GO across revisions", () => {
    const plan = approved.plan!;
    const second = { ...plan.projects[0], id: "second", code: "PRJ-SECOND", name: "Training" };
    const multi = { ...approved, plan: { ...plan, projects: [...plan.projects, second] } };
    const state = load(multi);
    const [first, other] = state.overview.queue;
    expect(state.overview.summary.awaitingCount).toBe(base + 2);
    expect(first.businessCaseCost).toBeNull();
    expect(state.getReview(other.projectId)?.name).toBe(second.name);
    const go = decision(first.projectId, "GO");
    const after = load(multi, [go]);
    expect(after.getReview(first.projectId)).toBeNull();
    expect(after.getReview(other.projectId)?.code).toBe(second.code);
    expect(after.overview.summary.awaitingCount).toBe(base + 1);
    expect(after.overview.history[0].projectCode).toBe(row.code);
    expect(load({ ...multi, revision: 2 }, [go]).overview.summary.awaitingCount).toBe(base + 2);
    expect(load(approved, [go]).overview.queue).toEqual(fundingOverviewFixture.queue);
  });

  it("never presents a foreign amount as EUR and requires a rationale for manual allocation", () => {
    const plan = approved.plan!;
    const state = load({ ...approved, form: { ...approved.form, currency: "USD" },
      plan: { ...plan, run: { ...plan.run!, currency: "USD" } } });
    const review = state.getReview(state.overview.queue[0].projectId)!;
    expect(review.board).toMatchObject({ fundingRequested: 24000, currency: "USD" });
    expect(review.remaining).toBeNull();
    expect(state.overview.summary.queueBusinessCaseCost).toBeNull();
    const input = { bucket: "CTC", amount: 17000, costCenter: "", rationale: "", confirmed: true };
    expect(fundingChecks(review, input).canGo).toBe(false);
    expect(fundingChecks(review, { ...input, rationale: "Separate estimate" }).canGo).toBe(true);
  });
});
