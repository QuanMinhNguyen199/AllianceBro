import { describe, expect, it } from "vitest";
import { bubblePosition, filterRegister, groupByPortfolio, matrixScale, riskLevel, riskScore, type PortfolioProject } from "./dashboard-model";

const project = (over: Partial<PortfolioProject>): PortfolioProject => ({
  code: "PRJ-1",
  name: "Sample",
  portfolio: "Retail",
  deliveryModel: "Agile",
  lifecycle: "IN_DELIVERY",
  phase: "EXECUTING",
  health: "GREEN",
  start: null,
  end: null,
  budget: 100,
  spent: 0,
  elapsed: 0,
  forecast: 100,
  benefitsPerYear: 0,
  bookedFte: 0,
  nextMilestone: null,
  allMilestonesAchieved: false,
  lateMilestones: 0,
  openRisks: 0,
  highRisks: 0,
  value: 1,
  risk: { cost: 0, schedule: 0, raid: 0, health: 0 },
  reasons: [],
  ...over,
});

describe("risk score", () => {
  it("adds the four parts and maps them to levels", () => {
    const p = project({ risk: { cost: 2, schedule: 1, raid: 1, health: 1 } });
    expect(riskScore(p)).toBe(5);
    expect(riskLevel(5)).toBe("HIGH");
    expect(riskLevel(3)).toBe("MEDIUM");
    expect(riskLevel(2)).toBe("LOW");
  });
});

describe("filterRegister", () => {
  const list = [project({ code: "A", lifecycle: "DEFERRED" }), project({ code: "B", lifecycle: "CLOSED", name: "Network" })];

  it("keeps deferred under Active, matches exact lifecycles and searches code or name", () => {
    expect(filterRegister(list, "", "ACTIVE").map((p) => p.code)).toEqual(["A"]);
    expect(filterRegister(list, "", "CLOSED").map((p) => p.code)).toEqual(["B"]);
    expect(filterRegister(list, "network", "ALL").map((p) => p.code)).toEqual(["B"]);
  });
});

describe("groupByPortfolio", () => {
  it("sorts portfolios and projects and rolls up totals with the worst health", () => {
    const groups = groupByPortfolio([
      project({ code: "B2", portfolio: "Retail", budget: 50, health: "RED" }),
      project({ code: "A1", portfolio: "Claims" }),
      project({ code: "B1", portfolio: "Retail", budget: 30, health: "AMBER" }),
    ]);
    expect(groups.map((g) => g.portfolio)).toEqual(["Claims", "Retail"]);
    expect(groups[1].rows.map((p) => p.code)).toEqual(["B1", "B2"]);
    expect(groups[1]).toMatchObject({ budget: 80, health: "RED" });
  });
});

describe("matrix layout", () => {
  it("clamps outliers by scaling to in-range values and twice the average", () => {
    expect(matrixScale([0.2, 0.4, 50], 0.5)).toBeCloseTo(1.1);
    expect(matrixScale([], 0)).toBe(0.5);
  });

  it("places bubbles inside the plot area", () => {
    expect(bubblePosition(0, 0, 1)).toEqual({ left: 4, bottom: 5 });
    expect(bubblePosition(5, 8, 1)).toEqual({ left: 96, bottom: 95 });
  });
});
