import { describe, expect, it } from "vitest";
import { buildDemoDemands } from "@/features/demands/demo";
import { latestRows } from "@/features/demands/model";
import { validatedVersion } from "./validated-version";

const rows = latestRows(buildDemoDemands());
const recovery = rows.find(row => row.name === "Automated Subrogation Recovery")!;

describe("Validated business cases", () => {
  it("keeps the locked projects, financial summary and event order together", () => {
    const { events, snapshot, totals } = validatedVersion(recovery);
    expect(events).toHaveLength(9);
    expect(events[0]).toMatchObject({ gate: "board", by: "Đặng Quang Quốc Toàn" });
    expect(events[1].due).toBe("2026-12-11");
    expect(events.at(-1)?.at).toBe(snapshot.submittedAt);
    expect(snapshot.plan.projects[0].code).toBe("PC-01014");
    expect(snapshot.plan.phases.map(p => p.order)).toEqual(["1", "2", "3"]);
    expect(totals).toEqual({ project: 182160, costs: 144500, benefits: 450000, npv: 66586 });
    expect(snapshot.plan.lockedTotals).toEqual(totals);
  });

  it("shows recorded decisions without inventing assignments or a skipped architecture review", () => {
    const { snapshot } = validatedVersion(recovery);
    const version = validatedVersion(recovery, {
      ...snapshot, code: recovery.code, created: recovery.created, submitted: true, decision: undefined,
      plan: { ...snapshot.plan, skipArchitecture: true, lockedTotals: undefined },
      boardDecision: { at: Date.now(), reviewer: "Board", result: "approvedWithConditions", comment: "Conditions" },
    });
    expect(version.events.map(e => e.gate)).toEqual(["board", "finance", "businessOwner", undefined]);
    expect(version.events[0]).toMatchObject({ conditional: true, comment: "Conditions", by: "Board" });
    expect(version.totals).toBeUndefined();
  });

  it("keeps the empty history and unavailable simulation for a case without records", () => {
    const version = validatedVersion(rows.find(row => row.code === "BC-CLM-03")!);
    expect(version.events).toEqual([]);
    expect(version.totals).toBeUndefined();
  });
});
