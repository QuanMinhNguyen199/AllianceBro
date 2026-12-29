import type { BudgetChangeRecord, GovernanceOutcome } from "@/features/projects/budget-change";
import { demoProjectOverview } from "@/features/projects/demo";
import { buildDemoClosure } from "@/features/projects/lifecycle-demo";
import type { ClosureRecord } from "@/features/projects/lifecycle-model";
import type { GovernanceRequest } from "./budget-change-model";
import type { GovernanceDecision } from "./governance-decisions";

// shortcut: demo bridge only. With ppm-api the Budget Changes queue reads the PM requests directly
// (GET /portfolio/budget-changes) and this file goes away.

const budgetId = (r: BudgetChangeRecord) => `pm-bc-${r.id}`;
export const closureKey = (c: ClosureRecord) => `${c.code}|${c.at}`;
const closureId = (c: ClosureRecord) => `pm-cl-${closureKey(c)}`;

export function fromProjectRequests(budgetChanges: BudgetChangeRecord[], closures: ClosureRecord[]): GovernanceRequest[] {
  const projectOf = (code: string) => demoProjectOverview.projects.find((p) => p.code === code);
  const changes = budgetChanges.flatMap((r): GovernanceRequest[] => {
    const p = projectOf(r.code);
    if (!p) return [];
    const from = r.fromCode ? projectOf(r.fromCode) : null;
    return [
      {
        id: budgetId(r),
        type: "BUDGET_CHANGE",
        projectCode: r.code,
        projectName: p.name,
        submittedAt: r.at.slice(0, 10),
        submittedBy: null,
        requestKey: r.issueKey,
        amount: r.amount,
        allocatedBudget: p.approvedBudget,
        spent: p.actualSpend,
        budgetAfter: p.approvedBudget + r.amount,
        reason: from ? `${r.reason} (nhận từ ${from.code} ${from.name})` : r.reason,
      },
    ];
  });
  const closing = closures.flatMap((c): GovernanceRequest[] => {
    const info = buildDemoClosure(c.code);
    if (!info) return [];
    const over = info.finalCost - info.budget;
    return [
      {
        id: closureId(c),
        type: "CLOSURE",
        projectCode: c.code,
        projectName: info.name,
        submittedAt: c.at.slice(0, 10),
        submittedBy: null,
        closureReason: c.reason === "MERGED" ? "Gộp vào dự án khác" : null,
        allocatedBudget: info.budget,
        finalCost: info.finalCost,
        unspent: Math.max(0, -over),
        overBudget: over > 0 ? over : null,
        handover: c.handover.trim() || null,
        lessonsLearned: c.lessons.trim() || null,
      },
    ];
  });
  return [...changes, ...closing];
}

// The Portfolio Manager's decisions as the PM screens read them: budget changes by request id,
// closures by code and request time.
export function pmOutcomes(budgetChanges: BudgetChangeRecord[], closures: ClosureRecord[], decisions: GovernanceDecision[]) {
  const byId = new Map(decisions.map((d) => [d.requestId, { approved: d.approved, comment: d.comment }]));
  const pick = <T,>(list: T[], id: (x: T) => string, key: (x: T) => string): Record<string, GovernanceOutcome> =>
    Object.fromEntries(list.flatMap((x) => (byId.has(id(x)) ? [[key(x), byId.get(id(x))!]] : [])));
  return { budget: pick(budgetChanges, budgetId, (r) => r.id), closures: pick(closures, closureId, closureKey) };
}
