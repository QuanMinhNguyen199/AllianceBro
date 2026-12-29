import { describe, expect, it } from "vitest";
import { buildDemoDemands } from "@/features/demands/demo";
import { latestRows } from "@/features/demands/model";
import { validatedVersion } from "./validated-version";
import { rates } from "./plan-demo";
import { emptyPlan, readyToRun, type Line } from "./plan";
import { exampleTotals, simulatedPlan, simulationInputs, simulationResult } from "./simulation-snapshot";
import { exampleYears } from "./simulation-years";

const recovery = latestRows(buildDemoDemands()).find(row => row.code === "DM-036")!;

describe("simulation results by version", () => {
  it("reconciles DM-036 V1 inputs with each year and the locked EUR totals", () => {
    const { snapshot, totals } = validatedVersion(recovery);
    const { plan } = snapshot;
    const result = simulationResult(plan, snapshot.form.currency)!;
    expect(readyToRun(snapshot.form, plan)).toBe(true);
    expect(result.currency).toBe("EUR");
    expect(plan.run).toMatchObject(simulationInputs(plan, result.currency));
    const years = result.years!;
    expect(years.map(row => row.year)).toEqual([2026, 2027, 2028, 2029, 2030]);
    const project = plan.projects[0];
    for (const line of [...plan.resources, ...plan.costs, ...plan.benefits]) {
      expect(line.project).toBe(project.id);
    }
    for (const resource of plan.resources) {
      const rate = rates.find(item => item.name === resource.rate)!;
      expect(Number(resource.amount)).toBe(rate.value * Number(resource.effort));
    }
    const delivery = plan.resources.reduce((sum, line) => sum + Number(line.amount), 0);
    for (const row of years) {
      const cash = (lines: Line[]) => lines.reduce((sum, line) => {
        const first = Number(line.start.slice(0, 4));
        const last = line.recurrence === "once" ? first : Number(line.end.slice(0, 4));
        return row.year >= first && row.year <= last ? sum + Number(line.amount) : sum;
      }, 0);
      expect(row.project).toBe(row.year === Number(project.start.slice(0, 4)) ? delivery : 0);
      expect(row.runIT).toBe(cash(plan.costs.filter(line => line.classification === "it")));
      expect(row.runNonIT).toBe(cash(plan.costs.filter(line => line.classification === "nonIT")));
      expect(row.benefits).toBe(cash(plan.benefits));
    }
    const total = (field: "project" | "costs" | "benefits" | "present") =>
      years.reduce((sum, row) => sum + row[field], 0);
    expect(totals).toEqual({
      project: total("project"), costs: total("costs"), benefits: total("benefits"), npv: total("present"),
    });
  });

  it("keeps the recovery fixture specific to its version and currency", () => {
    for (const row of [{ ...recovery, revision: 2 }, { ...recovery, currency: "USD" }, { ...recovery, code: "DM-035" }]) {
      const { snapshot } = validatedVersion(row);
      expect(simulationResult(snapshot.plan, row.currency)).toBeUndefined();
    }
  });

  it("uses the saved currency and independent results for each run", () => {
    const draft = simulatedPlan(emptyPlan, "USD");
    const locked = simulatedPlan(emptyPlan, "EUR",
      { project: 182160, costs: 144500, benefits: 450000, npv: 66586 }, "recovery");
    const result = simulationResult(JSON.parse(JSON.stringify(locked)), "VND");
    expect(result?.currency).toBe("EUR");
    expect(result?.years?.[1].project).toBe(182160);
    expect(simulationResult(draft, "VND")?.years?.[1].project).toBe(24000);
    expect(draft.run?.years).not.toBe(simulatedPlan(emptyPlan, "USD").run?.years);
  });

  it("does not invent annual data for missing, invalid or totals-only snapshots", () => {
    const plan = simulatedPlan(emptyPlan, "EUR");
    expect(simulationResult({ ...plan, simulated: false }, "EUR")).toBeUndefined();
    expect(simulationResult({ ...emptyPlan, simulated: true }, "EUR")).toBeUndefined();
    const summary = simulatedPlan(emptyPlan, "EUR", { ...exampleTotals, npv: 42 });
    expect(simulationResult(summary, "EUR")?.years).toBeUndefined();
    expect(simulationResult(summary, "EUR")?.totals?.npv).toBe(42);
    const invalid = { ...plan, run: { ...plan.run!, years: [{ ...exampleYears.standard[0], costs: NaN }] } };
    expect(simulationResult(invalid, "EUR")?.years).toBeUndefined();
  });

  it.each(Object.entries(exampleYears))("keeps the IT split and cash flows consistent for %s", (_, years) => {
    let balance = 0;
    for (const row of years) {
      expect(row.runIT + row.runNonIT).toBe(row.costs);
      expect(row.benefits - row.costs - row.project).toBe(row.net);
      balance += row.net;
      expect(row.cumulative).toBe(balance);
    }
  });
});
