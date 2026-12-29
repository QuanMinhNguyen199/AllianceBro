import { describe, expect, it } from "vitest";
import { addItem, deleteItems, noChanges } from "./budget-changes";
import { buildBudgetReportFixture, buildBusinessCaseBudgetFixture, generatedLineCount } from "./budget-fixtures";

// The fixtures stand in for ppm-api; these tests keep the demo consistent with the edits made on screen.
describe("business case budget fixture", () => {
  it("links the seeded depreciation line to its CAPEX item", () => {
    const { items } = buildBusinessCaseBudgetFixture("bc-1", false);
    const capex = items.find((i) => i.group === "CAPEX");
    expect(items.find((i) => i.group === "DEPRECIATION")?.sourceItemId).toBe(capex?.id);
  });

  it("applies additions, deletions and generation to the items and totals", () => {
    const base = buildBusinessCaseBudgetFixture("bc-2", false);
    let changes = addItem(noChanges, { id: "new-1", sourceItemId: null, name: "Extra", group: "PROJECT_COST", itClassification: "IT", amount: 1000, monthIncurred: "2027-05", years: null });
    changes = deleteItems(changes, [base.items[1].id]);
    const after = buildBusinessCaseBudgetFixture("bc-2", false, { ...changes, generated: true });
    expect(after.items.some((i) => i.id === "new-1")).toBe(true);
    expect(after.items.some((i) => i.id === base.items[1].id)).toBe(false);
    expect(after.items.length).toBe(base.items.length + generatedLineCount(noChanges));
    expect(generatedLineCount({ ...noChanges, generated: true })).toBe(0);
  });

  it("puts a confirmed Business Case in the IT plan and the report", () => {
    expect(buildBusinessCaseBudgetFixture("bc-2", false, { ...noChanges, confirmed: true }).status).toBe("IN_PLAN");
    const before = buildBudgetReportFixture(2027, false).businessCaseCount;
    expect(buildBudgetReportFixture(2027, false, { "bc-2": { ...noChanges, confirmed: true } }).businessCaseCount).toBe(before + 1);
  });
});
