import { describe, expect, it } from "vitest";
import { addItem, deleteItems, depreciationRecord, editItem, hasDepreciation, noChanges, readBudgetChanges, validateCostItem, type CostItemInput } from "./budget-changes";

const input = (over: Partial<CostItemInput> = {}): CostItemInput => ({
  name: "Licence",
  group: "LICENSE",
  itClassification: "IT",
  amount: 1000,
  monthIncurred: "2027-03",
  years: null,
  ...over,
});

describe("validateCostItem", () => {
  it("checks name, amount, month and depreciation years in the Canvas order", () => {
    expect(validateCostItem(input())).toBeNull();
    expect(validateCostItem(input({ name: " ", amount: 0 }))).toBe("enterName");
    expect(validateCostItem(input({ amount: 0 }))).toBe("enterAmount");
    expect(validateCostItem(input({ amount: null }))).toBe("enterAmount");
    expect(validateCostItem(input({ monthIncurred: "2027-13" }))).toBe("chooseMonth");
    expect(validateCostItem(input({ group: "DEPRECIATION", years: 11 }))).toBe("depreciationYears");
    expect(validateCostItem(input({ group: "DEPRECIATION", years: 2.5 }))).toBe("depreciationYears");
    expect(validateCostItem(input({ group: "DEPRECIATION", years: 3 }))).toBeNull();
  });
});

describe("change reducers", () => {
  it("edits added items in place and overrides existing ones", () => {
    const added = addItem(noChanges, { ...input(), id: "new-1", sourceItemId: null });
    expect(editItem(added, "new-1", input({ amount: 2000 })).added[0].amount).toBe(2000);
    expect(editItem(added, "bc-1-0", input({ amount: 3000 })).edited["bc-1-0"].amount).toBe(3000);
  });

  it("drops added items and records deletions of existing ones", () => {
    let changes = addItem(noChanges, { ...input(), id: "new-1", sourceItemId: null });
    changes = editItem(changes, "bc-1-0", input());
    changes = deleteItems(changes, ["new-1", "bc-1-0", "bc-1-0"]);
    expect(changes.added).toEqual([]);
    expect(changes.edited).toEqual({});
    expect(changes.deleted).toEqual(["bc-1-0"]);
  });
});

describe("readBudgetChanges", () => {
  it("keeps valid entries and fills missing flags", () => {
    const parsed = readBudgetChanges('{"bc-1":{"added":[],"deleted":["x"]},"bad":5}');
    expect(Object.keys(parsed)).toEqual(["bc-1"]);
    expect(parsed["bc-1"]).toMatchObject({ deleted: ["x"], edited: {}, confirmed: false });
    expect(readBudgetChanges("not json")).toEqual({});
  });
});

describe("depreciation", () => {
  it("builds a 3-year line from January next year linked to the CAPEX item", () => {
    const record = depreciationRecord({ id: "cx", name: "Server", amount: 100, itClassification: "IT" }, 2028, "dep-1");
    expect(record).toMatchObject({ group: "DEPRECIATION", amount: 33.33, monthIncurred: "2028-01", years: 3, sourceItemId: "cx" });
    expect(hasDepreciation([{ sourceItemId: "cx" }], "cx")).toBe(true);
    expect(hasDepreciation([{ sourceItemId: null }], "cx")).toBe(false);
  });
});
