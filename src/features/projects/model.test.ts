import { describe, expect, it } from "vitest";
import { groupProjects, matchesLifecycle, matchesSearch, sortAttention, worstHealth, type AttentionItem, type ProjectRow } from "./model";

const row = (over: Partial<ProjectRow>): ProjectRow => ({
  code: "PRJ-1",
  name: "Sample",
  portfolio: "Retail",
  deliveryModel: "Agile",
  lifecycle: "IN_DELIVERY",
  phase: "EXECUTING",
  health: "GREEN",
  start: null,
  end: null,
  approvedBudget: 100,
  actualSpend: 0,
  spentRatio: 0,
  elapsedRatio: 0,
  spendSignal: null,
  nextMilestone: null,
  allMilestonesAchieved: false,
  lateMilestones: 0,
  openRisks: 0,
  highRisks: 0,
  ...over,
});

describe("matchesLifecycle", () => {
  it("keeps deferred projects under Active but drops stopped and closed", () => {
    expect(matchesLifecycle(row({ lifecycle: "DEFERRED" }), "ACTIVE")).toBe(true);
    expect(matchesLifecycle(row({ lifecycle: "STOPPED" }), "ACTIVE")).toBe(false);
    expect(matchesLifecycle(row({ lifecycle: "CLOSED" }), "ACTIVE")).toBe(false);
  });

  it("matches one lifecycle exactly or everything for All", () => {
    expect(matchesLifecycle(row({ lifecycle: "CLOSED" }), "CLOSED")).toBe(true);
    expect(matchesLifecycle(row({ lifecycle: "DEFERRED" }), "IN_DELIVERY")).toBe(false);
    expect(matchesLifecycle(row({ lifecycle: "STOPPED" }), "ALL")).toBe(true);
  });
});

describe("matchesSearch", () => {
  it("searches code and name case-insensitively", () => {
    const r = row({ code: "PRJ-101", name: "Nâng cấp CRM" });
    expect(matchesSearch(r, "prj-1")).toBe(true);
    expect(matchesSearch(r, "crm")).toBe(true);
    expect(matchesSearch(r, "  ")).toBe(true);
    expect(matchesSearch(r, "data")).toBe(false);
  });
});

describe("worstHealth", () => {
  it("returns the worst RAG and ignores projects without a report", () => {
    expect(worstHealth([row({ health: "GREEN" }), row({ health: null }), row({ health: "AMBER" })])).toBe("AMBER");
    expect(worstHealth([row({ health: null })])).toBeNull();
  });
});

describe("groupProjects", () => {
  it("groups by the chosen dimension, sorted by name then code, with group totals", () => {
    const groups = groupProjects(
      [
        row({ code: "B-2", portfolio: "Retail", approvedBudget: 50, lateMilestones: 1, health: "RED" }),
        row({ code: "A-1", portfolio: "Claims", approvedBudget: 20 }),
        row({ code: "B-1", portfolio: "Retail", approvedBudget: 30 }),
      ],
      "portfolio",
    );
    expect(groups.map((g) => g.key)).toEqual(["Claims", "Retail"]);
    expect(groups[1].rows.map((r) => r.code)).toEqual(["B-1", "B-2"]);
    expect(groups[1]).toMatchObject({ approvedBudget: 80, lateMilestones: 1, health: "RED" });
  });
});

describe("sortAttention", () => {
  it("orders by alert type, then severity, then project", () => {
    const item = (id: string, order: number, projectCode: string): AttentionItem => ({
      id,
      order,
      severity: order <= 4 ? 1 : 2,
      projectCode,
      kind: "RAID_MEDIUM",
      message: "",
      when: null,
    });
    expect(sortAttention([item("c", 5, "A"), item("b", 1, "Z"), item("a", 1, "B")]).map((i) => i.id)).toEqual(["a", "b", "c"]);
  });
});
