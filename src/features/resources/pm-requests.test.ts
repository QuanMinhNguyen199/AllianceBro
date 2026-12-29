import { describe, expect, it } from "vitest";
import { fromProjectRequests } from "./pm-requests";

describe("fromProjectRequests", () => {
  it("turns a PM request into a pending RM request", () => {
    const [r] = fromProjectRequests([{ id: "x", code: "PRJ-101", candidateId: "u-lan", role: "Developer", from: "2027-03-01", to: "2027-03-28", allocation: 40, reason: "", at: "2026-12-25T08:00:00Z" }]);
    expect(r).toMatchObject({ id: "pm-x", person: "Vũ Thị Lan", projectCode: "PRJ-101", allocation: 40, weeks: 4, requestedAt: "2026-12-25", peakLoad: 0 });
    expect(r.estimatedCost).toBe(Math.round(r.manDays * 500));
  });

  it("skips unknown people", () => {
    expect(fromProjectRequests([{ id: "y", code: "PRJ-101", candidateId: "nobody", role: "X", from: "2027-01-04", to: "2027-01-10", allocation: 10, reason: "", at: "2026-12-25" }])).toEqual([]);
  });
});
