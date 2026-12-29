import { describe, expect, it } from "vitest";
import { EMPTY_VALUE, formatDate, formatDateTime, formatMoney, formatMonthYear, formatNumber, formatPercent } from "@/lib/formatters";

// Intl may use non-breaking spaces; normalise before comparing.
const plain = (s: string) => s.replace(/[  ]/g, " ");

describe("formatNumber", () => {
  it("formats with vi separators", () => {
    expect(formatNumber(1234567.891, "vi", 2)).toBe("1.234.567,89");
  });

  it("formats with en separators", () => {
    expect(formatNumber(1234567.891, "en", 2)).toBe("1,234,567.89");
  });

  it("accepts numeric strings from the API", () => {
    expect(formatNumber("1000000000", "vi")).toBe("1.000.000.000");
  });

  it.each([null, undefined, "", "abc", Number.NaN])("returns placeholder for %s", (value) => {
    expect(formatNumber(value, "vi")).toBe(EMPTY_VALUE);
  });
});

describe("formatMoney", () => {
  it("appends the currency code", () => {
    expect(formatMoney(50000, "EUR", "vi")).toBe("50.000 EUR");
    expect(formatMoney(50000, "EUR", "en")).toBe("50,000 EUR");
  });

  it("keeps negative values", () => {
    expect(formatMoney(-1500, "VND", "vi")).toBe("-1.500 VND");
  });

  it("returns placeholder without a value", () => {
    expect(formatMoney(null, "EUR", "vi")).toBe(EMPTY_VALUE);
  });
});

describe("formatPercent", () => {
  it("scales ratios", () => {
    expect(plain(formatPercent(0.125, "ratio", "vi"))).toBe("12,5 %");
    expect(plain(formatPercent(0.125, "ratio", "en"))).toBe("12.5 %");
  });

  it("keeps percent points", () => {
    expect(plain(formatPercent(12.5, "percent", "vi"))).toBe("12,5 %");
  });

  it("returns placeholder without a value", () => {
    expect(formatPercent(undefined, "ratio", "vi")).toBe(EMPTY_VALUE);
  });
});

describe("formatDate", () => {
  // 2026-12-24 12:00 in Asia/Ho_Chi_Minh, independent of the machine time zone.
  const noonHcm = "2026-12-24T05:00:00Z";

  it("uses day/month order for vi and month/day for en", () => {
    expect(formatDate(noonHcm, "vi")).toBe("24/12/2026");
    expect(formatDate(noonHcm, "en")).toBe("12/24/2026");
  });

  it("formats in Asia/Ho_Chi_Minh", () => {
    // 23:30 UTC on the 23rd is already the 24th in Vietnam.
    expect(formatDate("2026-12-23T23:30:00Z", "vi")).toBe("24/12/2026");
  });

  it("formats month and year", () => {
    expect(formatMonthYear(noonHcm, "vi")).toBe("12/2026");
    expect(formatMonthYear(noonHcm, "en")).toBe("12/2026");
    expect(formatMonthYear(null, "vi")).toBe(EMPTY_VALUE);
  });

  it("includes the time", () => {
    expect(plain(formatDateTime(noonHcm, "vi"))).toContain("12:00");
  });

  it.each([null, "", "not-a-date"])("returns placeholder for %s", (value) => {
    expect(formatDate(value, "vi")).toBe(EMPTY_VALUE);
  });
});
