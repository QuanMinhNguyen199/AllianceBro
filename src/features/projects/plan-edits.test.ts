import { describe, expect, it } from "vitest";
import { buildDemoPlan } from "./plan-demo";
import { baselineBlock, readPlanChanges, validateMilestone, validateTask, type TaskInput } from "./plan-edits";

const task: TaskInput = { phaseId: "p1", name: "Build", assigneeId: "u-an", start: "2027-01-04", end: "2027-01-29", effortDays: 10 };

describe("validateTask", () => {
  it("needs a name, a phase and both dates in order", () => {
    expect(validateTask({ ...task, name: " " }, "DRAFT", "")).toBe("taskFields");
    expect(validateTask({ ...task, end: "2027-01-01" }, "DRAFT", "")).toBe("endBeforeStart");
    expect(validateTask(task, "DRAFT", "")).toBeNull();
  });

  it("asks for a reason once the plan is baselined", () => {
    expect(validateTask(task, "BASELINED", "")).toBe("reason");
    expect(validateTask(task, "REBASELINING", "Scope change")).toBeNull();
  });
});

describe("validateMilestone", () => {
  it("needs a name, a phase and a target date", () => {
    expect(validateMilestone({ phaseId: "p1", name: "Go-live", targetDate: "" }, "DRAFT", "")).toBe("milestoneFields");
    expect(validateMilestone({ phaseId: "p1", name: "Go-live", targetDate: "2027-03-01" }, "BASELINED", "")).toBe("reason");
  });
});

describe("baselineBlock", () => {
  const plan = buildDemoPlan("PRJ-101");

  it("blocks an empty plan and tasks without an assignee", () => {
    expect(baselineBlock({ ...plan, wbs: [] }, "ok")).toEqual({ kind: "noTasks" });
    const wbs = plan.wbs.map((w, i) => (i === 1 ? { ...w, assignee: null } : w));
    expect(baselineBlock({ ...plan, wbs }, "ok")).toEqual({ kind: "noAssignee", count: 1 });
  });

  it("blocks a plan that ends past the approved end plus 10%", () => {
    const wbs = plan.wbs.map((w) => (w.isPhase ? w : { ...w, plannedEnd: "2030-12-31" }));
    expect(baselineBlock({ ...plan, approvedStart: "2026-01-01", approvedEnd: "2026-12-31", wbs }, "ok")?.kind).toBe("pastEnd");
  });

  it("asks for a note last", () => {
    expect(baselineBlock({ ...plan, approvedEnd: null }, " ")).toEqual({ kind: "note" });
    expect(baselineBlock({ ...plan, approvedEnd: null }, "Agreed with sponsor")).toBeNull();
  });
});

describe("readPlanChanges", () => {
  it("ignores broken storage", () => {
    expect(readPlanChanges("{bad")).toEqual({});
    expect(readPlanChanges('{"A":[{"kind":"REBASELINE","at":"x"},null]}')).toEqual({ A: [{ kind: "REBASELINE", at: "x" }] });
  });
});
