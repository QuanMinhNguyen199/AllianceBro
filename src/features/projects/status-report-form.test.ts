import { describe, expect, it } from "vitest";
import { parseActual, rationaleRequired, reportBlock, validatePublish, type ReportForm, type ReportSuggestion } from "./status-report-form";

const allGreen = { overall: "GREEN", schedule: "GREEN", budget: "GREEN", scope: "GREEN", risk: "GREEN", resource: "GREEN" } as const;
const suggestion = { rag: allGreen } as ReportSuggestion;
const form = (over: Partial<ReportForm> = {}): ReportForm => ({
  rag: { ...allGreen },
  summary: "On track",
  achievements: "Design done",
  nextPriorities: "Build",
  rationale: "",
  eac: 100,
  ...over,
});

describe("rationaleRequired", () => {
  it("is optional when everything is green and matches the suggestion", () => {
    expect(rationaleRequired(form(), suggestion)).toBe(false);
  });

  it("is required for Amber or Red, or when Overall differs from the suggestion", () => {
    expect(rationaleRequired(form({ rag: { ...allGreen, budget: "AMBER" } }), suggestion)).toBe(true);
    expect(rationaleRequired(form(), { rag: { ...allGreen, overall: "AMBER" } } as ReportSuggestion)).toBe(true);
  });
});

describe("validatePublish", () => {
  it("checks the rationale first, then summary, achievements and priorities", () => {
    expect(validatePublish(form(), suggestion)).toBeNull();
    expect(validatePublish(form({ rag: { ...allGreen, risk: "RED" }, summary: "" }), suggestion)).toBe("rationale");
    expect(validatePublish(form({ summary: " " }), suggestion)).toBe("summary");
    expect(validatePublish(form({ achievements: "" }), suggestion)).toBe("achievements");
    expect(validatePublish(form({ nextPriorities: "" }), suggestion)).toBe("nextPriorities");
  });
});

describe("reportBlock", () => {
  it("blocks closed projects and a second report in the same week without a draft", () => {
    expect(reportBlock(true, false, false)).toBe("closed");
    expect(reportBlock(false, true, false)).toBe("alreadyPublished");
    expect(reportBlock(false, true, true)).toBeNull();
    expect(reportBlock(false, false, false)).toBeNull();
  });
});

describe("parseActual", () => {
  it("accepts a decimal comma and rejects text", () => {
    expect(parseActual("12,5")).toBe(12.5);
    expect(parseActual(" 1 200 ")).toBe(1200);
    expect(parseActual("-3")).toBe(-3);
    expect(parseActual("abc")).toBeNull();
    expect(parseActual("")).toBeNull();
  });
});
