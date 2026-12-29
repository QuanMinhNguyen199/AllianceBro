import { describe, expect, it } from "vitest";
import {
  applyKickoffs,
  closureValid,
  failedChecks,
  readClosures,
  readKickoffs,
  validateKickoff,
  type ClosureInfo,
  type KickoffForm,
  type KickoffQueue,
} from "./lifecycle-model";

const form = (over: Partial<KickoffForm> = {}): KickoffForm => ({
  managerId: "pm-1",
  start: "2027-02-01",
  end: "2027-12-31",
  objectives: "Go live",
  scope: "CRM only",
  deliverables: "Portal",
  ...over,
});

describe("validateKickoff", () => {
  it("checks manager, dates and texts in the Canvas order", () => {
    expect(validateKickoff(form())).toBeNull();
    expect(validateKickoff(form({ managerId: "", end: "" }))).toBe("chooseManager");
    expect(validateKickoff(form({ end: "2027-02-01" }))).toBe("endAfterStart");
    expect(validateKickoff(form({ start: "" }))).toBe("endAfterStart");
    expect(validateKickoff(form({ scope: "  " }))).toBe("fillText");
  });
});

describe("applyKickoffs", () => {
  const queue: KickoffQueue = {
    waiting: [
      { projectId: "a", code: "A", name: "A", plannedStart: null, plannedEnd: null, projectManagerId: null, allocatedBudget: 1, costCenter: null, businessCase: "BC", costLines: 0 },
      { projectId: "b", code: "B", name: "B", plannedStart: null, plannedEnd: null, projectManagerId: null, allocatedBudget: 1, costCenter: null, businessCase: "BC", costLines: 0 },
    ],
    started: [{ projectId: "z", code: "Z", name: "Z", startedOn: "2026-12-01", projectManager: null }],
    managers: [],
  };

  it("moves started projects from the waiting list to the top of recently started", () => {
    const result = applyKickoffs(queue, [{ projectId: "a", code: "A", name: "A", managerName: "An", start: "2027-01-01", end: "2027-06-30", at: "2026-12-25" }]);
    expect(result.waiting.map((w) => w.projectId)).toEqual(["b"]);
    expect(result.started.map((s) => s.code)).toEqual(["A", "Z"]);
    expect(applyKickoffs(queue, [])).toBe(queue);
  });
});

describe("closure", () => {
  const info = (over: Partial<ClosureInfo> = {}): ClosureInfo => ({
    code: "P",
    name: "P",
    budget: 100,
    openMilestones: 0,
    openTasks: 0,
    activeBookings: 0,
    openRaid: 0,
    lastReport: "2026-12-20",
    reportRecent: true,
    returnedComment: null,
    costs: [],
    finalCost: 90,
    ...over,
  });

  it("counts failed checks, including a missing or old report", () => {
    expect(failedChecks(info())).toBe(0);
    expect(failedChecks(info({ openTasks: 2, activeBookings: 1, reportRecent: false }))).toBe(3);
  });

  it("requires a handover note only when a check fails", () => {
    expect(closureValid(info(), "")).toBe(true);
    expect(closureValid(info({ openRaid: 1 }), " ")).toBe(false);
    expect(closureValid(info({ openRaid: 1 }), "Ops team takes over")).toBe(true);
  });
});

describe("storage readers", () => {
  it("keep only well-formed records", () => {
    expect(readKickoffs('[{"projectId":"a","code":"A","at":"x"},{"code":"B"}]')).toHaveLength(1);
    expect(readClosures('[{"code":"A","reason":"COMPLETED"},5]')).toHaveLength(1);
    expect(readClosures("{")).toEqual([]);
  });
});
