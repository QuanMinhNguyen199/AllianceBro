import { describe, expect, it } from "vitest";
import { applyPlanChanges, buildDemoPlan } from "./plan-demo";
import type { PlanChange } from "./plan-edits";

describe("applyPlanChanges", () => {
  it("sets up a plan from the method template", () => {
    const plan = applyPlanChanges(buildDemoPlan("PRJ-102"), "PRJ-102", [{ kind: "SETUP", method: "AGILE", source: "TEMPLATE", at: "2026-12-25" }]);
    expect(plan.status).toBe("DRAFT");
    expect(plan.method).toBe("AGILE");
    expect(plan.kpis.tasksTotal).toBeGreaterThan(0);
    expect(plan.wbs.every((w) => w.status === "NOT_STARTED")).toBe(true);
  });

  it("starts a blank plan with one phase and no tasks", () => {
    const plan = applyPlanChanges(buildDemoPlan("PRJ-102"), "PRJ-102", [{ kind: "SETUP", method: "WATERFALL", source: "BLANK", at: "2026-12-25" }]);
    expect(plan.wbs).toHaveLength(1);
    expect(plan.kpis.tasksTotal).toBe(0);
  });

  it("adds a task under its phase and records the change after a baseline", () => {
    const base = buildDemoPlan("PRJ-101");
    const phase = base.wbs.find((w) => w.isPhase && w.name === "Kiểm thử")!;
    const changes: PlanChange[] = [
      {
        kind: "TASK",
        id: "new",
        input: { phaseId: phase.id, name: "Kiểm thử hiệu năng", assigneeId: "u-binh", start: "2027-02-01", end: "2027-02-20", effortDays: 5 },
        reason: "Yêu cầu từ khách hàng",
        at: "2026-12-25T00:00:00Z",
      },
    ];
    const plan = applyPlanChanges(base, "PRJ-101", changes);
    const row = plan.wbs.find((w) => w.id === "new")!;
    expect(row.wbs).toBe("4.3");
    expect(row.assignee).toBe("Trần Thị Bình");
    expect(plan.kpis.tasksTotal).toBe(base.kpis.tasksTotal + 1);
    expect(plan.changes[0]).toMatchObject({ kind: "CHANGE", reason: "Yêu cầu từ khách hàng" });
  });

  it("confirms a new baseline and supersedes the old one", () => {
    const changes: PlanChange[] = [
      { kind: "BASELINE", note: "Đã thống nhất với sponsor", at: "2026-12-26" },
      { kind: "REBASELINE", at: "2026-12-25" },
    ];
    const plan = applyPlanChanges(buildDemoPlan("PRJ-101"), "PRJ-101", changes);
    expect(plan.status).toBe("BASELINED");
    expect(plan.changes[0]).toMatchObject({ kind: "BASELINE", status: "CONFIRMED", reason: "Đã thống nhất với sponsor" });
    expect(plan.changes.filter((c) => c.kind === "BASELINE" && c.status === "SUPERSEDED")).toHaveLength(1);
  });
});
