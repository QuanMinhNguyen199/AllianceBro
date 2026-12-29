import { cashFlow, ownershipCost } from "./finance-data";
import { describe, expect, it } from "vitest";
import { latestRows } from "@/features/demands/model";
import { buildDemoDemands } from "@/features/demands/demo";
import { mergeDrafts, readDrafts } from "@/features/business-cases/model";
import { financeDemo } from "./finance-demo";
import { boardHistory } from "./board-demo";
import { pendingBoard, recordFinanceDecision, recordBoardDecision, createRevision } from "./workflow";
import { boardQueue, emptyState, overviewUrl, readBoardState, resolveProposal } from "./portfolio-decisions";
import { demoDeferral, demoPortfolioDashboard as dashboard } from "@/features/portfolio/dashboard-demo";
import { applyBoardResults, applyProposals, listProposals, proposalBlock, readProposals } from "@/features/portfolio/what-if";

const { drafts, demands } = financeDemo(buildDemoDemands(), []);
const saved = drafts.find(item => item.code === "BC-CLM-02")!;
const row = latestRows(demands).find((r) => r.code === saved.code)!;
const input = { result: "approved" as const, reviewer: "QA", at: Date.now(), comment: " Ready " };
const ready = recordFinanceDecision(row, saved, input)!;

describe("Board Decision", () => {
  it("keeps the round 2 approval trail and unrounded board figures for retention V1", () => {
    const item = boardHistory.find(r => r.code === "DEM-2026-0005" && r.round === 2)!;
    expect([item.ownerDecision, item.financeDecision, item.boardDecision].map(d => d?.at))
      .toEqual([24, 32, 46].map(minute => Date.UTC(2026, 10, 6, 7, minute)));
    expect(item.boardDecision?.comment).toBe("Approved");
    expect(item.plan.simulated).toBe(true);
    expect(cashFlow(item).paid).toBe(2028);
    expect(ownershipCost(item)).toEqual({ total: 457717, year: 2027, amount: 286815 });
    expect(ownershipCost(boardHistory.find(r => r.code === item.code && r.round === 4)!)).toEqual(ownershipCost(item));
  });
  it("requires finance approval, a matching version and a reason", () => {
    expect(boardHistory).toHaveLength(19);
    expect(recordBoardDecision(row, saved, input)).toBeUndefined();
    expect(recordBoardDecision({ ...row, revision: 8 }, ready, input)).toBeUndefined();
    expect(recordBoardDecision(row, ready, { ...input, comment: "  " })).toBeUndefined();
    expect(pendingBoard(row, ready)).toBe(true);
  });
  it.each([
    ["approved", "Validated"], ["approvedWithConditions", "Validated"],
    ["returned", "Returned"], ["rejected", "Rejected"],
  ] as const)("stores %s and blocks repeat decisions", (result, status) => {
    const decision = recordBoardDecision(row, ready, { ...input, result })!;
    const [restored] = readDrafts(JSON.stringify([decision]));
    const latest = latestRows(mergeDrafts(demands, [restored])).find((r) => r.code === row.code)!;
    expect(latest.status).toBe(status);
    expect(recordBoardDecision(row, restored, input)).toBeUndefined();
    const revision = createRevision(latest, restored);
    if (result === "returned") expect(revision?.history?.[0].boardDecision?.comment).toBe("Ready");
    else expect(revision).toBeUndefined();
  });
});

describe("Portfolio decisions", () => {
  const at = "2026-12-28T06:00:00Z";
  const next = { ...demoDeferral, id: "PRJ-107-G01", at };
  const proposals = listProposals([demoDeferral, next], dashboard.projects);
  it("keeps repeat submissions for the same project independent across reloads", () => {
    const rejected = resolveProposal(emptyState, proposals, demoDeferral.id, "reject", at)!;
    expect(boardQueue(proposals, rejected)).toEqual({ pending: [proposals[0]], tasks: [] });
    expect(resolveProposal(rejected, proposals, demoDeferral.id, "confirm", at)).toBeUndefined();
    expect(resolveProposal(rejected, proposals, next.code, "confirm", at)).toBeUndefined();
    const confirmed = resolveProposal(rejected, proposals, next.id, "confirm", at)!;
    const restored = readBoardState(JSON.stringify(confirmed));
    const { pending, tasks } = boardQueue([...proposals, ...proposals], restored);
    expect(pending).toHaveLength(0);
    expect(tasks).toHaveLength(4);
    expect(tasks.every(t => t.due === "2027-01-02T06:00:00.000Z" && t.proposalId === next.id)).toBe(true);
    expect(resolveProposal(restored, proposals, next.id, "reject", at)).toBeUndefined();
    expect(boardQueue(proposals, { ...restored, completed: [tasks[0].id] }).tasks).toHaveLength(3);
  });

  it("tracks completed tasks by proposal even when both were confirmed", () => {
    const first = resolveProposal(emptyState, proposals, demoDeferral.id, "confirm", at)!;
    const second = resolveProposal(first, proposals, next.id, "confirm", at)!;
    const completed = boardQueue(proposals, first).tasks.map(t => t.id);
    const { tasks } = boardQueue(proposals, { ...second, completed });
    expect(tasks.map(t => t.proposalId)).toEqual(Array(4).fill(next.id));
  });

  it("reopens What-if after the decision and keeps the next proposal pending", () => {
    const first = resolveProposal(emptyState, proposals, demoDeferral.id, "reject", at)!;
    const done = applyBoardResults(dashboard, first.decisions);
    const project = done.projects.find(p => p.code === next.code)!;
    expect(proposalBlock(project, done.governance)).toBeNull();
    expect(done.boardWaiting).toEqual([]);
    const again = applyBoardResults(applyProposals(dashboard, [next]), first.decisions);
    expect(proposalBlock(project, again.governance)).toBe("pending");
    expect(again.summary.governance.board).toBe(1);
    const second = resolveProposal(first, proposals, next.id, "confirm", at)!;
    const result = applyBoardResults(again, second.decisions);
    expect(result.governance.find(g => g.id === next.id)?.status).toBe("DECIDED");
    expect(result.governance.find(g => g.id === demoDeferral.id)?.status).toBe("WITHDRAWN");
    expect(result.summary.governance.board).toBe(0);
  });

  it("drops malformed records and encodes only the project code for overview links", () => {
    expect(readBoardState("{")).toEqual(emptyState);
    expect(readBoardState(JSON.stringify({ decisions: { x: { result: "confirm", at: "bad" } }, completed: [null] }))).toEqual(emptyState);
    expect(readProposals(JSON.stringify([next, next, { ...next, id: "PRJ-107-G02", impact: null }]))).toEqual([next]);
    expect(overviewUrl("A & B/#1")).toBe("/projects?project=A%20%26%20B%2F%231");
  });
});
