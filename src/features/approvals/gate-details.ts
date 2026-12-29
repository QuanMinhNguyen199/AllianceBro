import { architectureCosts } from "./architecture-demo";
import { dueDate } from "./demo";
import { ownerHistory } from "./owner-demo";
import type { ReviewRequest } from "./review-queue";

export function gateDetails(item: ReviewRequest, finance = false, board = false) {
  const { plan } = item;
  const mock = ownerHistory.includes(item);
  const totals = item.plan.simulated ? item.plan.lockedTotals : undefined;
  const resources = plan.resources.some(r => r.amount) ? plan.resources.map(r => ({
    name: r.role, group: r.group, rate: +r.rate, days: +r.effort, amount: r.amount ? Number(r.amount) : undefined,
  })) : architectureCosts(item).resources;
  return {
    financialLines: item.plan,
    totals, resources, mock, stale: !!plan.run && plan.run.resourceInputs !== JSON.stringify(plan.resources), summaryOnly: !!totals,
    due: item.dueAt ?? dueDate((board ? item.financeDecision?.at : finance ? item.ownerDecision?.at : item.decision?.at) ?? item.submittedAt),
    currency: item.plan.run?.currency ?? item.form.currency,
  };
}
