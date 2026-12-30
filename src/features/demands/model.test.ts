import { describe, expect, it } from "vitest";
import { buildDemoDemands } from "./demo";
import { inboxAction, inboxPage, inboxStats, initials, latestRows, statusFilter, statusOptions } from "./model";

const now = new Date(2026, 11, 24, 12).getTime();
const demands = buildDemoDemands(now);
const rows = latestRows(demands);

describe("Demand Inbox", () => {
  it("offers only permitted actions for the current status", () => {
    expect(inboxAction("Draft", true)).toBe("edit");
    expect(inboxAction("Draft", false)).toBe("view");
    expect(inboxAction("InReview", false)).toBe("track");
    for (const status of ["Returned", "Validated", "Rejected", "Selected"] as const) {
      expect(inboxAction(status, true)).toBe("view");
    }
  });

  it("limits the status filters to the supported options", () => {
    expect(statusOptions).toEqual(["All", "Draft", "InReview", "Returned", "Validated"]);
    expect(statusFilter("Rejected")).toBe("All");
    expect(statusFilter("Selected")).toBe("All");
  });

  it("displays the newest version once, independently of input order", () => {
    const first = demands[0];
    expect(latestRows([{ ...first, versions: [...first.versions].reverse() }])[0])
      .toMatchObject({ revision: 2, status: "Draft" });
    expect(inboxStats(rows, now)).toEqual({ All: 40, Draft: 14, Returned: 0, InReview: 3, Validated: 23, recent: 1 });
  });

  it("counts a returned revision only when it is current", () => {
    const returned = latestRows([{ ...demands[0], versions: [{ revision: 3, status: "Returned" }, ...demands[0].versions] }]);
    expect(inboxPage(returned, "", "Returned", 1).total).toBe(1);
    expect(inboxStats(returned, now)).toMatchObject({ Draft: 0, Returned: 1 });
  });

  it("searches owner, name or code before pagination and combines with status", () => {
    expect(inboxPage(rows, " tran minh tri ", "All", 1).rows[0].owner).toBe("Trần Minh Trí");
    expect(inboxPage(rows, "ppm tool", "Draft", 1).total).toBe(1);
    expect(inboxPage(rows, "dm-040", "Draft", 1).total).toBe(1);
    expect(inboxPage(rows, "dm-040", "InReview", 1).total).toBe(0);
  });

  it("orders by creation time and clamps missing or invalid pages", () => {
    expect(latestRows([...demands].reverse())[0].code).toBe("DM-040");
    expect(inboxPage(rows, "", "All", 0).rows).toHaveLength(6);
    expect(inboxPage(rows, "", "All", 100).rows).toHaveLength(4);
    expect(inboxPage(rows, "", "All", 0, 10).rows).toHaveLength(10);
    expect(inboxPage(rows, "", "InReview", NaN).page).toBe(1);
    expect(inboxPage([], "", "All", 3)).toEqual({ total: 0, page: 1, rows: [] });
    expect(statusFilter("unknown")).toBe("All");
  });

  it("takes initials from the first and last parts of an owner name", () => {
    expect(initials("  Trần  Minh Trí ")).toBe("TT");
    expect(initials("Ethan")).toBe("E");
    expect(initials("")).toBe("—");
  });
});
