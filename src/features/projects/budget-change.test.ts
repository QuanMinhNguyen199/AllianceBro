import { describe, expect, it } from "vitest";
import { openRequest, readBudgetChanges, validateBudgetChange, type BudgetChangeInput, type BudgetChangeRecord } from "./budget-change";

const input: BudgetChangeInput = { amount: 20000, reason: "Môi trường tạm", issueKey: "PRJ-103-I01", fromCode: null };

describe("validateBudgetChange", () => {
  it("needs a non-zero whole amount and a reason", () => {
    expect(validateBudgetChange({ ...input, amount: 0 }, "PRJ-103")).toBe("amount");
    expect(validateBudgetChange({ ...input, amount: 10.5 }, "PRJ-103")).toBe("amount");
    expect(validateBudgetChange({ ...input, reason: " " }, "PRJ-103")).toBe("reason");
    expect(validateBudgetChange(input, "PRJ-103")).toBeNull();
  });

  it("checks the donor project", () => {
    expect(validateBudgetChange({ ...input, fromCode: "PRJ-103" }, "PRJ-103")).toBe("sameProject");
    expect(validateBudgetChange({ ...input, amount: -5000, fromCode: "PRJ-104" }, "PRJ-103")).toBe("release");
    expect(validateBudgetChange({ ...input, fromCode: "PRJ-104" }, "PRJ-103")).toBeNull();
  });
});

describe("openRequest", () => {
  const record: BudgetChangeRecord = { ...input, id: "b1", code: "PRJ-103", at: "2026-12-25" };
  it("finds the undecided request of a project", () => {
    expect(openRequest([record], {}, "PRJ-103")).toBe(record);
    expect(openRequest([record], { b1: { approved: false, comment: "x" } }, "PRJ-103")).toBeNull();
    expect(openRequest([record], {}, "PRJ-101")).toBeNull();
  });
});

describe("readBudgetChanges", () => {
  it("ignores broken storage", () => {
    expect(readBudgetChanges("[")).toEqual([]);
    expect(readBudgetChanges('[{"code":"P","amount":1},{"x":1}]')).toHaveLength(1);
  });
});
