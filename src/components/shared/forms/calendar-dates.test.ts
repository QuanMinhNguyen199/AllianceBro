import { describe, expect, it } from "vitest";
import { addDays, addMonths, calendarDays, displayDate, parseDate } from "./calendar-dates";

describe("calendar fields", () => {
  it("round trips both locale formats and compact keyboard entry", () => {
    for (const locale of ["vi", "en"] as const) {
      const iso = "2028-02-29";
      const text = displayDate(iso, locale);
      expect(text).toBe(locale === "vi" ? "29/02/2028" : "02/29/2028");
      expect(parseDate(text, "date", locale)).toBe(iso);
      expect(parseDate(text.replaceAll("/", ""), "date", locale)).toBe(iso);
      expect(parseDate("022028", "month", locale)).toBe("2028-02");
      expect(displayDate("2028-02", locale)).toBe("02/2028");
      expect(parseDate("1/2027", "month", locale)).toBe("2027-01");
    }
  });

  it.each(["29/02/2027", "31/04/2026", "00/12/2026", "01/13/2026", "31/12/0000", "12/12", ""])("rejects invalid date %s", value => {
    expect(parseDate(value, "date", "vi")).toBe("");
  });

  it("clamps on month and year navigation without rolling into March", () => {
    expect(addMonths("2028-01-31", 1)).toBe("2028-02-29");
    expect(addMonths("2028-02-29", -12)).toBe("2027-02-28");
    expect(addMonths("2027-01-31", -1)).toBe("2026-12-31");
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDays("0001-01-01", -1)).toBe("");
    expect(addMonths("9999-12-31", 1)).toBe("");
  });

  it("renders six Monday-first weeks across year boundaries", () => {
    const days = calendarDays("2027-01-31");
    expect(days).toHaveLength(42);
    expect(days[0]).toBe("2026-12-28");
    expect(days[41]).toBe("2027-02-07");
    expect(calendarDays("2027-02-15")[0]).toBe("2027-02-01");
    expect(calendarDays("2028-02-01")).toContain("2028-02-29");
  });
});
