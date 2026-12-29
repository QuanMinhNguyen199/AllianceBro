import { describe, expect, it } from "vitest";
import { barSpan, markerPosition, timelineMonths } from "./gantt-layout";

describe("timelineMonths", () => {
  it("lists the first day of every month in range, across years", () => {
    expect(timelineMonths("2026-11-15", "2027-02-03")).toEqual(["2026-11-01", "2026-12-01", "2027-01-01", "2027-02-01"]);
  });
});

describe("barSpan", () => {
  const start = "2026-01-01";
  const end = "2026-12-31";

  it("places a bar proportionally to the year", () => {
    const span = barSpan(start, end, "2026-01-01", "2026-06-30");
    expect(span.left).toBe(0);
    expect(span.width).toBeCloseTo((181 / 365) * 100, 5);
  });

  it("clamps bars outside the timeline and keeps a minimum width", () => {
    expect(barSpan(start, end, "2025-06-01", "2026-01-31").left).toBe(0);
    expect(barSpan(start, end, "2026-12-31", "2027-03-01").left + barSpan(start, end, "2026-12-31", "2027-03-01").width).toBeLessThanOrEqual(101.3);
    expect(barSpan(start, end, "2026-05-01", "2026-05-01").width).toBeGreaterThanOrEqual(1.2);
  });
});

describe("markerPosition", () => {
  it("returns a percentage inside the range and null outside", () => {
    expect(markerPosition("2026-01-01", "2026-12-31", "2026-01-01")).toBe(0);
    expect(markerPosition("2026-01-01", "2026-12-31", "2027-01-05")).toBeNull();
    expect(markerPosition("2026-01-01", "2026-12-31", "2025-12-31")).toBeNull();
  });
});
