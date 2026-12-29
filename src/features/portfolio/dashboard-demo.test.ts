import { describe, expect, it } from "vitest";
import { applyBoardConfirmations, demoPortfolioDashboard as data } from "./dashboard-demo";
import type { ProposalRecord } from "./what-if";

const proposal = (over: Partial<ProposalRecord>): ProposalRecord => ({
  id: "PRJ-110-G01",
  code: "PRJ-110",
  kind: "STOP",
  target: null,
  impact: { costEur: -90000, scheduleDays: 0, fteFreed: 1 },
  note: "",
  by: "Nguyễn Văn An",
  at: "2026-12-28T09:00:00Z",
  ...over,
});
const row = (d: typeof data, code: string) => d.projects.find((p) => p.code === code)!;
const rollup = (d: typeof data, portfolio: string) => d.rollups.find((r) => r.portfolio === portfolio);

describe("demoPortfolioDashboard", () => {
  it("derives the lifecycle counts from the projects", () => {
    expect(data.lifecycleCounts).toEqual({ PLANNING: 0, INITIATING: 1, EXECUTING: 4, CLOSING: 1, DEFERRED: 1, STOPPED: 1, CLOSED: 1 });
  });
});

describe("applyBoardConfirmations", () => {
  it("stops a confirmed project and takes it out of the running totals", () => {
    const next = applyBoardConfirmations(data, [proposal({})], { "PRJ-110-G01": { result: "confirm" } });
    expect(row(next, "PRJ-110")).toMatchObject({ lifecycle: "STOPPED", phase: "STOPPED" });
    expect(next.summary.delivery.total).toBe(data.summary.delivery.total - 1);
    expect(next.summary.finance.budget).toBe(data.summary.finance.budget - row(data, "PRJ-110").budget);
    expect(next.lifecycleCounts).toMatchObject({ EXECUTING: 3, STOPPED: 2 });
    expect(rollup(next, "Dữ liệu")!.projects).toBe(rollup(data, "Dữ liệu")!.projects - 1);
  });

  it("defers a project and keeps it in the running totals", () => {
    const next = applyBoardConfirmations(data, [proposal({ id: "PRJ-104-G01", code: "PRJ-104", kind: "DEFER" })], { "PRJ-104-G01": { result: "confirm" } });
    expect(row(next, "PRJ-104")).toMatchObject({ lifecycle: "DEFERRED", phase: "DEFERRED" });
    expect(next.summary.delivery.total).toBe(data.summary.delivery.total);
    expect(next.lifecycleCounts.DEFERRED).toBe(2);
  });

  it("moves a switched project between portfolio rollups", () => {
    const next = applyBoardConfirmations(data, [proposal({ kind: "SWITCH", target: "Bán lẻ" })], { "PRJ-110-G01": { result: "confirm" } });
    expect(row(next, "PRJ-110").portfolio).toBe("Bán lẻ");
    expect(rollup(next, "Dữ liệu")!.projects).toBe(rollup(data, "Dữ liệu")!.projects - 1);
    expect(rollup(next, "Bán lẻ")!.projects).toBe(rollup(data, "Bán lẻ")!.projects + 1);
  });

  it("applies confirmations oldest first and ignores rejected or undecided proposals", () => {
    const defer = proposal({ id: "PRJ-110-G01", kind: "DEFER", at: "2026-12-20T09:00:00Z" });
    const stop = proposal({ id: "PRJ-110-G02", kind: "STOP", at: "2026-12-28T09:00:00Z" });
    const next = applyBoardConfirmations(data, [stop, defer], { "PRJ-110-G01": { result: "confirm" }, "PRJ-110-G02": { result: "confirm" } });
    expect(row(next, "PRJ-110").lifecycle).toBe("STOPPED");
    expect(applyBoardConfirmations(data, [proposal({})], { "PRJ-110-G01": { result: "reject" } })).toBe(data);
    expect(applyBoardConfirmations(data, [proposal({})], {})).toBe(data);
  });
});
