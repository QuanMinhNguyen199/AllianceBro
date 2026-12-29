import { describe, expect, it } from "vitest";
import { applyDashboardReleases, applyDecisions, applyReleases, bookedCost, freeCapacity, readDecisions, readReleases, validateDecision, type DecisionRecord } from "./decisions";
import { buildDemoDashboard, demoBookingQueue, THIS_MONDAY } from "./demo";

const [busy, free] = demoBookingQueue.requests;
// first outlook week the free request covers
const firstWeek = demoBookingQueue.outlookWeeks.findIndex((w) => w >= free.from);
const decide = (over: Partial<DecisionRecord>): DecisionRecord => ({ requestId: free.id, kind: "CONFIRM", allocation: free.allocation, reason: "", at: "2026-12-25", ...over });

describe("validateDecision", () => {
  it("needs a reason to decline and a whole percentage to confirm", () => {
    expect(validateDecision(free, "DECLINE", 0, " ")).toBe("reason");
    expect(validateDecision(free, "DECLINE", 0, "On leave")).toBeNull();
    expect(validateDecision(free, "CONFIRM", 0, "")).toBe("allocation");
    expect(validateDecision(free, "CONFIRM", 101, "")).toBe("allocation");
    expect(validateDecision(free, "CONFIRM", 40, "")).toBeNull();
  });

  it("refuses a partial booking when nothing is free", () => {
    expect(freeCapacity(busy)).toBe(0);
    expect(validateDecision(busy, "PARTIAL", 0, "")).toBe("noFree");
  });
});

describe("bookedCost", () => {
  it("scales the estimate with the booked percentage", () => {
    expect(bookedCost(free, free.allocation / 2)).toBe(free.estimatedCost / 2);
  });
});

describe("applyDecisions", () => {
  it("moves a confirmed request into the history and the outlook", () => {
    const queue = applyDecisions(demoBookingQueue, [decide({})]);
    expect(queue.requests.some((r) => r.id === free.id)).toBe(false);
    expect(queue.history[0]).toMatchObject({ person: free.person, outcome: "CONFIRMED", allocation: free.allocation, note: "" });
    const row = queue.outlook.find((o) => o.person === free.person)!;
    expect(row.confirmed[firstWeek]).toBe(free.allocation);
    expect(row.requested[firstWeek]).toBe(0);
  });

  it("records an adjusted percentage as partial with a note", () => {
    const queue = applyDecisions(demoBookingQueue, [decide({ allocation: 40 })]);
    expect(queue.history[0]).toMatchObject({ outcome: "PARTIAL", allocation: 40 });
    expect(queue.history[0].note).toContain("60% → 40%");
  });

  it("keeps the decline reason and books nothing", () => {
    const queue = applyDecisions(demoBookingQueue, [decide({ kind: "DECLINE", reason: "Đang nghỉ phép" })]);
    expect(queue.history[0]).toMatchObject({ outcome: "DECLINED", note: "Đang nghỉ phép" });
    expect(queue.outlook.find((o) => o.person === free.person)!.confirmed[firstWeek]).toBe(0);
  });
});

describe("readDecisions", () => {
  it("ignores broken storage", () => {
    expect(readDecisions("{")).toEqual([]);
    expect(readDecisions('[{"requestId":"q1","kind":"CONFIRM"},{"x":1}]')).toHaveLength(1);
  });
});

describe("releases", () => {
  const release = { person: "Lê Minh Cường", projectCode: "PRJ-108", at: "2026-12-25" };

  it("moves a release into the history", () => {
    const queue = applyReleases(demoBookingQueue, [release]);
    expect(queue.releases).toHaveLength(0);
    expect(queue.history[0]).toMatchObject({ outcome: "RELEASED", person: release.person });
  });

  it("drops the stopped-project booking from the dashboard", () => {
    const data = applyDashboardReleases(buildDemoDashboard(THIS_MONDAY), [release]);
    expect(data.bookings.some((b) => b.projectCode === "PRJ-108")).toBe(false);
    expect(data.stoppedProjects.codes).toEqual([]);
    expect(data.exceptions.some((e) => e.kind === "RELEASE_REVIEW")).toBe(false);
  });

  it("ignores broken storage", () => {
    expect(readReleases("x")).toEqual([]);
  });
});
