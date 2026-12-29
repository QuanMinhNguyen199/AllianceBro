import { describe, expect, it } from "vitest";
import { bookedPercent, readRequests, requestDays, validateRequest, type BookingRequestInput, type Candidate } from "./booking-request";

const candidate: Candidate = {
  id: "u1",
  person: "An",
  role: "Developer",
  external: false,
  dayRate: 500,
  bookings: [
    { from: "2027-01-01", until: "2027-01-31", allocation: 50 },
    { from: "2027-01-25", until: null, allocation: 30 },
  ],
};
const input: BookingRequestInput = { candidateId: "u1", role: "Developer", from: "2027-02-01", to: "2027-02-28", allocation: 50, reason: "" };

describe("bookedPercent", () => {
  it("takes the busiest week in the window", () => {
    expect(bookedPercent(candidate, "2027-01-04", "2027-01-17")).toBe(50);
    expect(bookedPercent(candidate, "2027-01-18", "2027-02-14")).toBe(80);
    expect(bookedPercent(candidate, "2027-03-01", "2027-03-07")).toBe(30);
  });
});

describe("validateRequest", () => {
  it("checks dates, percentage and the outside-estimate reason", () => {
    expect(validateRequest({ ...input, to: "2027-01-01" }, candidate, true)).toEqual({ kind: "dates" });
    expect(validateRequest({ ...input, allocation: 0 }, candidate, true)).toEqual({ kind: "allocation" });
    expect(validateRequest(input, candidate, false)).toEqual({ kind: "reason" });
    expect(validateRequest({ ...input, reason: "Need ETL" }, candidate, false)).toBeNull();
  });

  it("refuses a request above the free capacity", () => {
    expect(validateRequest({ ...input, allocation: 80 }, candidate, true)).toEqual({ kind: "over", used: 30, free: 70 });
  });
});

describe("requestDays", () => {
  it("books allocation × working days", () => {
    expect(requestDays({ from: "2027-02-01", to: "2027-02-14", allocation: 50 })).toBe(5);
  });
});

describe("readRequests", () => {
  it("ignores broken storage", () => {
    expect(readRequests("nope")).toEqual([]);
    expect(readRequests('[{"candidateId":"u1","code":"P"},{"x":1}]')).toHaveLength(1);
  });
});
