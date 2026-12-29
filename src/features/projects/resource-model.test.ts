import { describe, expect, it } from "vitest";
import { coverageBand, coveragePage, detailRows, detailValue, filterRoles, unusedCapacity, type CoverageCell, type RoleCoverage } from "./resource-model";

const role = (id: string, kind: RoleCoverage["kind"], totalShortfall: number): RoleCoverage => ({
  id,
  role: id,
  seniority: null,
  kind,
  cells: [],
  totalShortfall,
});

const cell = (demand: number, capacity: number, over: Partial<CoverageCell> = {}): CoverageCell => ({
  demand,
  capacity,
  shortfall: Math.max(0, demand - capacity),
  estimate: 0,
  pending: 0,
  ...over,
});

describe("filterRoles", () => {
  const roles = [role("a", "ROLE", 0), role("b", "ROLE", 4), role("c", "OUTSIDE_BC", 0.01)];

  it("keeps every role, only roles with a gap, or only roles outside the Business Case", () => {
    expect(filterRoles(roles, "ALL")).toHaveLength(3);
    expect(filterRoles(roles, "GAPS").map((r) => r.id)).toEqual(["b"]);
    expect(filterRoles(roles, "OUTSIDE_BC").map((r) => r.id)).toEqual(["c"]);
  });
});

describe("coverageBand", () => {
  it("maps the uncovered share of demand to the heatmap bands", () => {
    expect(coverageBand(cell(0, 0))).toBe("NO_DEMAND");
    expect(coverageBand(cell(10, 10))).toBe("COVERED");
    expect(coverageBand(cell(10, 8))).toBe("UP_TO_25");
    expect(coverageBand(cell(10, 5))).toBe("UP_TO_60");
    expect(coverageBand(cell(10, 2))).toBe("OVER_60");
  });
});

describe("coveragePage", () => {
  it("shows 12 months or 8 weeks at a time", () => {
    expect(coveragePage(16, "MONTH", 0)).toEqual({ page: 0, pages: 2, from: 0, to: 12 });
    expect(coveragePage(16, "MONTH", 1)).toEqual({ page: 1, pages: 2, from: 12, to: 16 });
    expect(coveragePage(70, "WEEK", 2)).toEqual({ page: 2, pages: 9, from: 16, to: 24 });
  });

  it("keeps the page in range when the period list shrinks", () => {
    expect(coveragePage(5, "WEEK", 4)).toEqual({ page: 0, pages: 1, from: 0, to: 5 });
    expect(coveragePage(0, "MONTH", 0)).toEqual({ page: 0, pages: 1, from: 0, to: 0 });
  });
});

describe("detail rows", () => {
  it("reads the estimate, demand, capacity, pending and unused capacity of a cell", () => {
    const c = cell(10, 12, { estimate: 9, pending: 3 });
    expect(detailRows.map((row) => detailValue(c, row))).toEqual([9, 10, 12, 3, 2]);
  });

  it("never reports negative unused capacity", () => {
    expect(unusedCapacity(cell(10, 4))).toBe(0);
  });
});
