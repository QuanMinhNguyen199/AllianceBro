import type { SavedDraft } from "@/features/business-cases/model";
import type { InboxRow } from "@/features/demands/model";
import { BUCKETS, COST_CENTERS, buildFundingReviewFixture, fundingOverviewFixture } from "./fixtures";
import { applyDecisions, queueSummary, type FundingDecision, type FundingReview } from "./funding-review";
import type { FundingQueueItem } from "./types";

type Case = { row: InboxRow; saved?: SavedDraft };

// Only the latest submitted revision with a recorded Board approval can add projects.
function boardReviews(cases: Case[]) {
  const reviews = new Map<string, FundingReview>();
  for (const { row, saved } of cases) {
    if (!saved?.submitted || row.status !== "Validated" || saved.code !== row.code ||
        saved.revision !== row.revision || !saved.plan) continue;
    const decision = saved.boardDecision;
    if (!decision || (decision.result !== "approved" && decision.result !== "approvedWithConditions")) continue;
    const decided = new Date(decision.at);
    if (!Number.isFinite(decided.getTime())) continue;
    const { plan, form } = saved;
    const withConditions = decision.result === "approvedWithConditions";
    const currency = plan.run?.currency ?? form.currency;
    // No FX conversion or per-project allocation of a case total in the browser.
    const requested = plan.projects.length === 1 ? plan.lockedTotals?.project ?? null : null;
    const resources = currency === "EUR" ? requested : null;
    const oneOff = plan.costs.some(line => line.recurrence === "once") ? null : 0;
    const total = oneOff === null ? null : resources;

    for (const project of plan.projects) {
      const projectId = "bc:" + row.code + ":v" + row.revision + ":" + project.id;
      reviews.set(projectId, {
        projectId, code: project.code || project.id, name: project.name,
        plannedStart: project.start, plannedEnd: project.end, priority: null,
        board: {
          businessCase: row.code + " · " + form.name + " · V" + row.revision,
          withConditions, decidedOn: decided.toISOString(),
          fundingRequested: requested, currency,
          rationale: decision.comment, conditions: withConditions ? decision.comment : null,
        },
        cost: { resources, oneOff, sharedOneOff: null, total },
        remaining: total, returned: false, defaultBucket: "CTC", defaultCostCenter: null,
        buckets: BUCKETS, costCenters: COST_CENTERS,
      });
    }
  }
  return reviews;
}

export function buildFundingQueue(cases: Case[], decisions: FundingDecision[], by: string | null) {
  const reviews = boardReviews(cases);
  const added: FundingQueueItem[] = Array.from(reviews.values(), (review) => ({
    projectId: review.projectId, code: review.code, name: review.name,
    businessCaseName: review.board.businessCase,
    businessCaseCost: review.cost.total, resourceCost: review.cost.resources,
    status: review.board.withConditions ? "AWAITING_CONDITIONS" : "AWAITING",
  }));
  const base = fundingOverviewFixture;
  const queue = [...added, ...base.queue];
  const overview = applyDecisions({
    ...base, queue, summary: { ...base.summary, ...queueSummary(queue) },
  }, decisions, by);

  function getReview(projectId: string) {
    const row = overview.queue.find(item => item.projectId === projectId);
    if (!row) return null;
    const review = reviews.get(projectId) ?? buildFundingReviewFixture(projectId);
    return review && { ...review, returned: row.status === "RETURNED" };
  }

  return { overview, getReview };
}
