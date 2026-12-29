import { describe, expect, it } from "vitest";
import { applyStatusWrites, buildDemoStatus, buildDemoSuggestion, isoWeek } from "./status-demo";
import type { ReportForm, ReportRecord } from "./status-report-form";

// The demo stands in for ppm-api; these tests keep the screen consistent after saving a report.
describe("isoWeek", () => {
  it("follows ISO 8601 including year boundaries", () => {
    expect(isoWeek(new Date(2026, 11, 25))).toEqual({ week: 52, monday: "2026-12-21", friday: "2026-12-25" });
    expect(isoWeek(new Date(2027, 0, 1)).week).toBe(53);
    expect(isoWeek(new Date(2027, 0, 4)).week).toBe(1);
  });
});

describe("buildDemoSuggestion", () => {
  it("suggests red when milestones are late and keeps scope green", () => {
    const s = buildDemoSuggestion("PRJ-103", new Date(2026, 11, 25));
    expect(s.rag.schedule).toBe("RED");
    expect(s.rag.overall).toBe("RED");
    expect(s.rag.scope).toBe("GREEN");
  });
});

describe("applyStatusWrites", () => {
  const code = "PRJ-110";
  const suggestion = buildDemoSuggestion(code, new Date(2026, 11, 25));
  const form: ReportForm = {
    rag: { overall: "GREEN", schedule: "GREEN", budget: "GREEN", scope: "GREEN", risk: "GREEN", resource: "GREEN" },
    summary: "All good",
    achievements: "Done",
    nextPriorities: "Next",
    rationale: "",
    eac: 150000,
  };
  const record = (status: ReportRecord["status"]): ReportRecord => ({ code, week: suggestion.week, status, form, at: "2026-12-25T09:00:00Z" });

  it("adds a draft to the history without changing the latest report", () => {
    const base = buildDemoStatus(code);
    const result = applyStatusWrites(base, suggestion, [record("DRAFT")], []);
    expect(result.hasDraft).toBe(true);
    expect(result.history[0]).toMatchObject({ period: `Week ${suggestion.week}`, draft: true });
    expect(result.latest?.period).toBe(base.latest?.period);
  });

  it("makes a published report the latest and counts it", () => {
    const base = buildDemoStatus(code);
    const result = applyStatusWrites(base, suggestion, [record("PUBLISHED")], []);
    expect(result.latest).toMatchObject({ period: `Week ${suggestion.week}`, summary: "All good" });
    expect(result.latest?.cost.estimateAtCompletion).toBe(150000);
    expect(result.publishedCount).toBe(base.publishedCount + 1);
    expect(result.hasDraft).toBe(false);
  });

  it("records benefit actuals with the achieved share", () => {
    const base = buildDemoStatus(code);
    const benefit = base.benefits[0];
    const result = applyStatusWrites(base, suggestion, [], [{ code, benefitId: benefit.id, actual: 15, note: "pilot", at: "2026-12-25" }]);
    expect(result.benefits[0]).toMatchObject({ actual: 15, note: "pilot", measuredAt: "2026-12-25", achievedRatio: 15 / (benefit.target ?? 1) });
  });
});
