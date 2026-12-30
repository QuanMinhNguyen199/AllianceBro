import { describe, expect, it } from "vitest";
import { compareUrgency, healthCauses, needsActionFirst, worstCount, type Health } from "./health";

const row = (code: string, health: Health | null, lifecycle = "IN_DELIVERY") => ({ code, health, lifecycle });

describe("healthCauses", () => {
  it("lists the areas that are not on track, worst first", () => {
    expect(healthCauses({ schedule: "AMBER", budget: "GREEN", scope: null, risk: "RED", resource: "AMBER" })).toEqual(["risk", "schedule", "resource"]);
    expect(healthCauses({ schedule: "GREEN" })).toEqual([]);
  });
});

describe("compareUrgency", () => {
  it("puts running projects that need action first and stopped ones last", () => {
    const rows = [row("P1", "GREEN"), row("P2", "RED", "STOPPED"), row("P3", "AMBER"), row("P4", "RED"), row("P0", null)];
    expect(rows.sort(compareUrgency).map((r) => r.code)).toEqual(["P4", "P3", "P0", "P1", "P2"]);
  });
});

describe("needsActionFirst", () => {
  it("orders groups by their most urgent project and keeps the order of equal groups", () => {
    const groups = [
      { key: "A", rows: [row("P1", "GREEN")] },
      { key: "B", rows: [row("P2", "RED", "CLOSED")] },
      { key: "C", rows: [row("P3", "GREEN"), row("P4", "RED")] },
      { key: "D", rows: [row("P5", null)] },
    ];
    const sorted = needsActionFirst(groups);
    expect(sorted.map((g) => g.key)).toEqual(["C", "A", "D", "B"]);
    expect(sorted[0].rows.map((r) => r.code)).toEqual(["P4", "P3"]);
  });
});

describe("worstCount", () => {
  it("counts running projects at the worst level only", () => {
    expect(worstCount([row("P1", "RED"), row("P2", "AMBER"), row("P3", "RED", "STOPPED")])).toEqual({ level: "RED", count: 1 });
    expect(worstCount([row("P1", "AMBER"), row("P2", "AMBER")])).toEqual({ level: "AMBER", count: 2 });
    expect(worstCount([row("P1", "GREEN"), row("P2", null)])).toBeNull();
  });
});
