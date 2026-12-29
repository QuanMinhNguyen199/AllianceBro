import { describe, expect, it } from "vitest";
import { filterPeople, filterRequests, isConflict, loadBand, outlookBand, type BookingRequest, type PersonLoad } from "./model";

describe("loadBand", () => {
  it("uses the dashboard thresholds relative to each person's capacity", () => {
    expect(loadBand(50, 0)).toBe("NO_CAPACITY");
    expect(loadBand(0, 100)).toBe("NONE");
    expect(loadBand(80, 100)).toBe("OK");
    expect(loadBand(81, 100)).toBe("HIGH");
    expect(loadBand(100, 100)).toBe("HIGH");
    expect(loadBand(45, 50)).toBe("HIGH");
    expect(loadBand(101, 100)).toBe("OVER");
  });
});

describe("outlookBand", () => {
  it("turns amber at 80% in the booking outlook", () => {
    expect(outlookBand(79)).toBe("OK");
    expect(outlookBand(80)).toBe("HIGH");
    expect(outlookBand(101)).toBe("OVER");
  });
});

describe("filterPeople", () => {
  const person = (over: Partial<PersonLoad>): PersonLoad => ({
    id: "p",
    name: "An",
    role: "Developer",
    external: false,
    capacity: 100,
    weeks: [],
    peak: 50,
    pending: 0,
    ...over,
  });
  const people = [person({ id: "a", name: "An", peak: 60 }), person({ id: "b", name: "Bình", role: "Tester", external: true, peak: 120 })];
  const ids = (list: PersonLoad[]) => list.map((p) => p.id);

  it("sorts the busiest first and filters by search, role and source", () => {
    expect(ids(filterPeople(people, "", "ALL", "ALL"))).toEqual(["b", "a"]);
    expect(ids(filterPeople(people, "tester", "ALL", "ALL"))).toEqual(["b"]);
    expect(ids(filterPeople(people, "", "Developer", "ALL"))).toEqual(["a"]);
    expect(ids(filterPeople(people, "", "ALL", "EXTERNAL"))).toEqual(["b"]);
    expect(ids(filterPeople(people, "", "ALL", "INTERNAL"))).toEqual(["a"]);
  });
});

describe("filterRequests", () => {
  const request = (over: Partial<BookingRequest>): BookingRequest => ({
    id: "r",
    person: "An",
    role: "Developer",
    manDays: 10,
    estimatedCost: 5000,
    projectCode: "PRJ-1",
    projectName: "A",
    allocation: 50,
    from: "2027-01-04",
    to: "2027-02-26",
    weeks: 8,
    requestedAt: "2026-12-20",
    peakLoad: 20,
    remainingBudget: 10000,
    ...over,
  });

  it("flags requests that would push the person above 100%", () => {
    expect(isConflict(request({ peakLoad: 60, allocation: 50 }))).toBe(true);
    expect(isConflict(request({ peakLoad: 50, allocation: 50 }))).toBe(false);
  });

  it("filters by project and conflicts, earliest start first", () => {
    const list = [
      request({ id: "late", from: "2027-03-01" }),
      request({ id: "conflict", from: "2027-01-11", peakLoad: 80 }),
      request({ id: "other", projectCode: "PRJ-2", from: "2027-01-04" }),
    ];
    expect(filterRequests(list, "ALL", false).map((r) => r.id)).toEqual(["other", "conflict", "late"]);
    expect(filterRequests(list, "PRJ-1", false).map((r) => r.id)).toEqual(["conflict", "late"]);
    expect(filterRequests(list, "ALL", true).map((r) => r.id)).toEqual(["conflict"]);
  });
});
