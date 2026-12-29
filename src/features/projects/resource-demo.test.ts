import { describe, expect, it } from "vitest";
import type { BookingRequestRecord } from "./booking-request";
import { applyBookingRequests, buildDemoResources } from "./resource-demo";

const request: BookingRequestRecord = { id: "r1", code: "PRJ-101", candidateId: "u-son", role: "Developer", from: "2027-02-01", to: "2027-02-28", allocation: 60, reason: "", at: "2026-12-25" };
const base = buildDemoResources("PRJ-101", "FULL");
const booking = (data: ReturnType<typeof applyBookingRequests>) => data.bookings.find((b) => b.id === "r1")!;

describe("applyBookingRequests", () => {
  it("keeps a request pending until the Resource Manager decides", () => {
    const data = applyBookingRequests(base, [request]);
    expect(booking(data).status).toBe("PENDING");
    expect(data.reconciliation.pendingRequests).toBe(base.reconciliation.pendingRequests + 1);
  });

  it("shows an adjusted approval", () => {
    const data = applyBookingRequests(base, [request], { r1: { allocation: 40, declined: false, note: "60% → 40%" } });
    expect(booking(data)).toMatchObject({ status: "CONFIRMED", allocation: 40, adjustedByRm: true, note: "60% → 40%" });
    expect(data.reconciliation.pendingRequests).toBe(base.reconciliation.pendingRequests);
  });

  it("shows a decline with its reason and frees the capacity", () => {
    const data = applyBookingRequests(base, [request], { r1: { allocation: 60, declined: true, note: "Nghỉ phép" } });
    expect(booking(data)).toMatchObject({ status: "DECLINED", note: "Nghỉ phép" });
    expect(data.candidates.find((c) => c.id === "u-son")!.bookings).toHaveLength(0);
  });
});

describe("buildDemoResources coverage", () => {
  const byMonth = buildDemoResources("PRJ-101", "FULL", "MONTH");
  const byWeek = buildDemoResources("PRJ-101", "FULL", "WEEK");
  const role = (data: typeof byMonth, name: string) => data.roles.find((r) => r.role === name)!;
  const total = (data: typeof byMonth, name: string) => role(data, name).cells.reduce((s, c) => s + c.demand, 0);

  it("uses one column per month and keeps the chart monthly whatever the scale", () => {
    expect(byMonth.periods.map((p) => p.start)).toEqual(byMonth.months);
    expect(byWeek.months).toEqual(byMonth.months);
    expect(byWeek.profile).toEqual(byMonth.profile);
  });

  it("starts weekly columns on Mondays, clipped to the reporting period", () => {
    const [first, second] = byWeek.periods;
    expect(first.start).toBe("2026-03-01");
    expect(new Date(second.start).getUTCDay()).toBe(1);
    expect(byWeek.periods.at(-1)!.end).toBe("2027-06-30");
  });

  it("shares the monthly figures out to the weeks", () => {
    expect(total(byWeek, "Developer")).toBeCloseTo(total(byMonth, "Developer"), 6);
  });

  it("counts pending requests Monday to Friday and keeps unused capacity", () => {
    const january = byMonth.periods.findIndex((p) => p.start === "2027-01-01");
    // 60% from Monday 04/01/2027: 20 working days in January
    expect(role(byMonth, "Data Engineer").cells[january].pending).toBe(12);
    expect(role(byMonth, "Tester").cells.some((c) => c.capacity > c.demand)).toBe(true);
  });

  it("reports the largest shortfall period in the chosen scale", () => {
    expect(byMonth.largestShortfall!.end.slice(0, 7)).toBe(byMonth.largestShortfall!.start.slice(0, 7));
    expect(Date.parse(byWeek.largestShortfall!.end) - Date.parse(byWeek.largestShortfall!.start)).toBeLessThanOrEqual(6 * 86_400_000);
  });
});
