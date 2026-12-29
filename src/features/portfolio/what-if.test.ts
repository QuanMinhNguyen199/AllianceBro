import { describe, expect, it } from "vitest";
import { demoPortfolioDashboard as data } from "./dashboard-demo";
import {
  applyBoardResults,
  applyProposals,
  confirmedProject,
  defaultImpact,
  impactView,
  listProposals,
  nextProposalId,
  proposalBlock,
  proposedImpact,
  readProposals,
  validateProposal,
  type ProposalRecord,
} from "./what-if";

const project = (code: string) => data.projects.find((p) => p.code === code)!;

// The shape the Board decision screen reads (FE-04).
const record = (over: Partial<ProposalRecord> = {}): ProposalRecord => ({
  id: "PRJ-103-G01",
  code: "PRJ-103",
  kind: "STOP",
  target: null,
  impact: { costEur: -300000, scheduleDays: 0, fteFreed: 0.7 },
  note: "",
  by: "Nguyễn Văn An",
  at: "2026-12-27T09:00:00Z",
  ...over,
});

describe("defaultImpact", () => {
  it("gives back the unspent budget and releases the booked people when stopping", () => {
    expect(defaultImpact(project("PRJ-101"), "STOP")).toEqual({ costEur: -160000, scheduleDays: 0, fteFreed: 1.9 });
  });

  it("defers by 365 days and frees nobody on a switch", () => {
    expect(defaultImpact(project("PRJ-101"), "DEFER")).toEqual({ costEur: 0, scheduleDays: 365, fteFreed: 1.9 });
    expect(defaultImpact(project("PRJ-101"), "SWITCH")).toEqual({ costEur: 0, scheduleDays: 0, fteFreed: 0 });
  });
});

describe("proposedImpact", () => {
  it("resets the fields the option hides", () => {
    const edited = { costEur: -5000, scheduleDays: 90, fteFreed: 2 };
    expect(proposedImpact("STOP", edited)).toEqual({ costEur: -5000, scheduleDays: 0, fteFreed: 2 });
    expect(proposedImpact("SWITCH", edited)).toEqual({ costEur: -5000, scheduleDays: 0, fteFreed: 0 });
    expect(proposedImpact("DEFER", edited)).toEqual(edited);
  });
});

describe("impactView", () => {
  it("shows the adjusted return next to the calculated one", () => {
    const view = impactView(project("PRJ-101"), "STOP", { costEur: -100000, scheduleDays: 0, fteFreed: 1 });
    expect(view).toMatchObject({ budgetReturned: 100000, calculatedReturn: 160000, benefitsLost: 210000 });
  });

  it("moves the planned end by the entered days", () => {
    const view = impactView(project("PRJ-101"), "DEFER", { costEur: 0, scheduleDays: 90, fteFreed: 1 });
    expect(view).toMatchObject({ newEnd: "2027-09-28", remainingSpend: 160000, benefitsLost: 0 });
  });

  it("shows 0, not -0, for an empty cost", () => {
    expect(Object.is(impactView(project("PRJ-101"), "STOP", { costEur: 0, scheduleDays: 0, fteFreed: 0 }).budgetReturned, 0)).toBe(true);
  });
});

describe("validateProposal", () => {
  const input = { kind: "STOP" as const, target: null, impact: { costEur: -1000, scheduleDays: 0, fteFreed: 1 }, note: "" };

  it("checks the target, the cost, the days and the FTE", () => {
    expect(validateProposal({ ...input, kind: "SWITCH" })).toBe("target");
    expect(validateProposal({ ...input, impact: { ...input.impact, costEur: Number.NaN } })).toBe("cost");
    expect(validateProposal({ ...input, kind: "DEFER", impact: { ...input.impact, scheduleDays: 0 } })).toBe("days");
    expect(validateProposal({ ...input, kind: "DEFER", impact: { ...input.impact, scheduleDays: 1.5 } })).toBe("days");
    expect(validateProposal({ ...input, impact: { ...input.impact, fteFreed: -1 } })).toBe("fte");
  });

  it("accepts a valid proposal and ignores the FTE on a switch", () => {
    expect(validateProposal(input)).toBeNull();
    expect(validateProposal({ ...input, kind: "SWITCH", target: "Bán lẻ", impact: { ...input.impact, fteFreed: Number.NaN } })).toBeNull();
  });
});

describe("nextProposalId", () => {
  it("numbers proposals per project", () => {
    expect(nextProposalId([], "PRJ-103")).toBe("PRJ-103-G01");
    expect(nextProposalId([record()], "PRJ-103")).toBe("PRJ-103-G02");
    expect(nextProposalId([record({ id: "PRJ-103-G02" })], "PRJ-103")).toBe("PRJ-103-G03");
    expect(nextProposalId([record()], "PRJ-101")).toBe("PRJ-101-G01");
  });
});

describe("proposalBlock", () => {
  it("blocks closed and stopped projects", () => {
    expect(proposalBlock(project("PRJ-109"), data.governance)).toBe("closed");
    expect(proposalBlock(project("PRJ-108"), data.governance)).toBe("stopped");
  });

  it("blocks a second proposal while one waits for the Board", () => {
    const next = applyProposals(data, [record()]);
    expect(proposalBlock(project("PRJ-103"), data.governance)).toBeNull();
    expect(proposalBlock(project("PRJ-103"), next.governance)).toBe("pending");
  });
});

describe("applyProposals", () => {
  it("adds a submitted case under the proposal id", () => {
    const next = applyProposals(data, [record({ id: "PRJ-110-G01", code: "PRJ-110", kind: "SWITCH", target: "Bán lẻ", note: "Gộp báo cáo" })]);
    expect(next.governance[0]).toMatchObject({ id: "PRJ-110-G01", projectCode: "PRJ-110", type: "SWITCH", status: "SUBMITTED", submittedAt: "2026-12-27", comment: "→ Bán lẻ. Gộp báo cáo" });
    expect(next.boardWaiting.at(-1)).toBe("Switch portfolio PRJ-110");
    expect(next.summary.governance.board).toBe(data.summary.governance.board + 1);
  });
});

describe("listProposals", () => {
  it("lists proposals for the Board newest first with the project name", () => {
    const older = record();
    const newer = record({ id: "PRJ-101-G01", code: "PRJ-101", kind: "DEFER", impact: { costEur: 0, scheduleDays: 180, fteFreed: 1.9 }, at: "2026-12-28T08:00:00Z" });
    const list = listProposals([older, newer, record({ id: "X-G01", code: "PRJ-999" })], data.projects);
    expect(list.map((p) => p.id)).toEqual(["PRJ-101-G01", "PRJ-103-G01"]);
    expect(list[0]).toMatchObject({ projectName: "Nâng cấp CRM bán lẻ", portfolio: "Bán lẻ", by: "Nguyễn Văn An", impact: { scheduleDays: 180 } });
  });
});

describe("confirmedProject", () => {
  it("stops or defers the project like GateBrd", () => {
    expect(confirmedProject(project("PRJ-110"), { kind: "STOP", target: null })).toMatchObject({ lifecycle: "STOPPED", phase: "STOPPED" });
    expect(confirmedProject(project("PRJ-110"), { kind: "DEFER", target: null })).toMatchObject({ lifecycle: "DEFERRED", phase: "DEFERRED" });
  });

  it("moves a switched project to the target portfolio and keeps it running", () => {
    expect(confirmedProject(project("PRJ-110"), { kind: "SWITCH", target: "Bán lẻ" })).toMatchObject({ portfolio: "Bán lẻ", lifecycle: "IN_DELIVERY" });
    expect(confirmedProject(project("PRJ-110"), { kind: "SWITCH", target: null })).toBe(project("PRJ-110"));
  });
});

describe("a second proposal for the same project", () => {
  it("can be sent once the Board has decided the first one", () => {
    const first = record({ id: "PRJ-110-G01", code: "PRJ-110", kind: "DEFER", impact: { costEur: 0, scheduleDays: 180, fteFreed: 1 } });
    const queued = applyProposals(data, [first]);
    expect(proposalBlock(project("PRJ-110"), queued.governance)).toBe("pending");
    const decided = applyBoardResults(queued, { "PRJ-110-G01": { result: "reject" } });
    expect(decided.governance.find((g) => g.id === "PRJ-110-G01")!.status).toBe("WITHDRAWN");
    expect(proposalBlock(project("PRJ-110"), decided.governance)).toBeNull();
    expect(nextProposalId([first], "PRJ-110")).toBe("PRJ-110-G02");
  });
});

describe("readProposals", () => {
  it("drops broken storage and records saved before proposals had an id", () => {
    expect(readProposals("{")).toEqual([]);
    expect(readProposals(JSON.stringify([{ code: "PRJ-103", kind: "STOP", target: null, note: "", at: "x" }, record()]))).toEqual([record()]);
  });
});
