import { describe, expect, it } from "vitest";
import { filterImpacts, filterRaid, riskMatrix, sortImpacts, sortRaid, type RaidItem, type TaskImpact } from "./risk-model";

const item = (over: Partial<RaidItem>): RaidItem => ({
  id: "x",
  key: "PRJ-R01",
  type: "RISK",
  title: "Vendor delay",
  owner: "An",
  status: "OPEN",
  likelihood: "MEDIUM",
  severity: "MEDIUM",
  score: 4,
  scoreLevel: "MEDIUM",
  response: null,
  resolutionPlan: null,
  dueDate: null,
  overdue: false,
  escalated: false,
  escalatedAt: null,
  affected: [],
  description: null,
  raisedOn: "2026-12-01",
  impactArea: null,
  cause: "",
  boardExplanation: "",
  ...over,
});

describe("filterRaid", () => {
  const items = [
    item({ id: "r1", key: "R01", scoreLevel: "HIGH", escalated: true }),
    item({ id: "r2", key: "R02", status: "CLOSED", owner: "Bình" }),
    item({ id: "i1", key: "I01", type: "ISSUE", severity: "CRITICAL", scoreLevel: "LOW" }),
  ];
  const ids = (list: RaidItem[]) => list.map((i) => i.id);

  it("splits by tab, with escalations across both types", () => {
    expect(ids(filterRaid(items, "risk", "", "ALL", "ALL"))).toEqual(["r1", "r2"]);
    expect(ids(filterRaid(items, "issue", "", "ALL", "ALL"))).toEqual(["i1"]);
    expect(ids(filterRaid(items, "escalation", "", "ALL", "ALL"))).toEqual(["r1"]);
  });

  it("filters risks by score level and issues by severity", () => {
    expect(ids(filterRaid(items, "risk", "", "ALL", "HIGH"))).toEqual(["r1"]);
    expect(ids(filterRaid(items, "issue", "", "ALL", "CRITICAL"))).toEqual(["i1"]);
    expect(ids(filterRaid(items, "issue", "", "ALL", "LOW"))).toEqual([]);
  });

  it("filters by status and searches title, owner and key", () => {
    expect(ids(filterRaid(items, "risk", "", "ACTIVE", "ALL"))).toEqual(["r1"]);
    expect(ids(filterRaid(items, "risk", "", "CLOSED", "ALL"))).toEqual(["r2"]);
    expect(ids(filterRaid(items, "risk", "bình", "ALL", "ALL"))).toEqual(["r2"]);
    expect(ids(filterRaid(items, "risk", "r01", "ALL", "ALL"))).toEqual(["r1"]);
  });
});

describe("sortRaid", () => {
  it("puts the highest score first and closed records last", () => {
    const sorted = sortRaid([
      item({ id: "low", score: 2 }),
      item({ id: "closed", score: 16, status: "CLOSED" }),
      item({ id: "high", score: 12 }),
    ]);
    expect(sorted.map((i) => i.id)).toEqual(["high", "low", "closed"]);
  });
});

describe("filterImpacts", () => {
  it("searches task, WBS and source records", () => {
    const impacts = [{ id: "a", task: "Build", wbs: "3.1", health: "BLOCKED" as const, origin: "DIRECT" as const, sources: ["R01"], impact: "" }];
    expect(filterImpacts(impacts, "3.1")).toHaveLength(1);
    expect(filterImpacts(impacts, "r01")).toHaveLength(1);
    expect(filterImpacts(impacts, "test")).toHaveLength(0);
  });
});

describe("sortImpacts", () => {
  it("puts blocked tasks first, then follows the plan order", () => {
    const impact = (id: string, health: TaskImpact["health"], wbs: string): TaskImpact => ({ id, task: id, wbs, health, origin: "DIRECT", sources: [], impact: "" });
    const rows = [impact("a", "ON_TRACK", "1"), impact("b", "AT_RISK", "3.10"), impact("c", "AT_RISK", "3.2"), impact("d", "BLOCKED", "4.1"), impact("e", "DELAYED", "2")];
    expect(sortImpacts(rows).map((i) => i.id)).toEqual(["d", "e", "c", "b", "a"]);
  });
});

describe("riskMatrix", () => {
  it("counts open risks by probability row and impact column", () => {
    const matrix = riskMatrix([
      item({ likelihood: "CRITICAL", severity: "LOW" }),
      item({ likelihood: "CRITICAL", severity: "LOW" }),
      item({ likelihood: "LOW", severity: "CRITICAL" }),
      item({ likelihood: "LOW", severity: "CRITICAL", status: "CLOSED" }),
      item({ type: "ISSUE", likelihood: "HIGH", severity: "HIGH" }),
    ]);
    expect(matrix[0][0]).toBe(2);
    expect(matrix[3][3]).toBe(1);
    expect(matrix.flat().reduce((s, n) => s + n, 0)).toBe(3);
  });
});
