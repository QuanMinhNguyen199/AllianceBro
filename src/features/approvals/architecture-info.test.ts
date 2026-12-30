import { describe, expect, it } from "vitest";
import { emptyArchitecture } from "@/features/business-cases/architecture";
import { architectureEmpty, architectureInfo } from "./architecture-info";
import { blankChecks, criteria, invalidAssessment, missingWork, results } from "./workflow";

describe("architecture information next to its criterion", () => {
  it("reports a wholly empty section once", () => {
    expect(architectureEmpty(undefined)).toBe(true);
    expect(architectureEmpty({ ...emptyArchitecture, systems: "  " })).toBe(true);
    expect(architectureEmpty({ ...emptyArchitecture, reuse: "Portal" })).toBe(false);
  });

  it("marks only the parts that are missing", () => {
    const value = { ...emptyArchitecture, sourcing: "buy", product: "CRM" };
    expect(architectureInfo("technology", value)).toEqual({
      given: [{ key: "sourcing", text: "buy" }, { key: "product", text: "CRM" }], missing: ["hosting"],
    });
    expect(architectureInfo("reuse", value)).toEqual({ given: [], missing: ["reuse"] });
  });

  it("treats an unknown choice as missing and never requires the optional notes", () => {
    expect(architectureInfo("privacy", { ...emptyArchitecture, personalData: "maybe" }).missing).toEqual(["personalData"]);
    expect(architectureInfo("privacy", { ...emptyArchitecture, personalData: "no" }).missing).toEqual([]);
  });
});

describe("missing work for the chosen result", () => {
  it("is empty exactly when the decision may be confirmed", () => {
    for (const result of results) for (const comment of ["", " ", "Because"]) for (let mask = 0; mask < 64; mask++) for (const note of ["", "Gap"]) {
      const checks = blankChecks();
      criteria.forEach((key, i) => { checks[key] = { checked: !!(mask & (1 << i)), note }; });
      const input = { result, comment, checks };
      const left = missingWork(input);
      expect(!left.checks && !left.notes && !left.comment, JSON.stringify(input)).toBe(!invalidAssessment(input));
    }
  });

  it("counts what is left", () => {
    const checks = blankChecks();
    checks.reuse = { checked: true, note: "" };
    checks.privacy = { checked: false, note: "Ask the DPO" };
    expect(missingWork({ result: "fit", comment: "", checks }).checks).toBe(5);
    expect(missingWork({ result: "conditional", comment: "", checks })).toEqual({ checks: 0, notes: 4, comment: true });
    expect(missingWork({ result: "return", comment: "", checks })).toEqual({ checks: 0, notes: 0, comment: true });
  });
});
