import { exampleYears, type SimulationYear } from "./simulation-years";
import type { Plan } from "./plan";

// Local simulation fixtures only. Production financial results come from the API.
export const exampleTotals = { npv: 15832, project: 24000, costs: 9000, benefits: 54000, months: 24 };

export function simulationInputs(plan: Plan, currency: string) {
  const { projects, phases, resources, costs, benefits, operating, reason, horizon } = plan;
  return {
    currency,
    inputs: JSON.stringify([currency, horizon, projects, phases, resources, costs, benefits, operating, reason]),
    resourceInputs: JSON.stringify(resources),
  };
}

export function simulatedPlan(plan: Plan, currency: string, totals?: Plan["lockedTotals"],
  forecast: NonNullable<Plan["run"]>["forecast"] = "standard"): Plan {
  const current = { ...plan, horizon: plan.horizon ?? { start: 2026, end: 2030 } };
  const years = forecast === "standard" && totals ? undefined : exampleYears[forecast];
  return { ...current, simulated: true, lockedTotals: totals ?? exampleTotals,
    run: { ...simulationInputs(current, currency), forecast, years: years && structuredClone(years) } };
}

function validYear(row: SimulationYear) {
  return row && Number.isInteger(row.year) && [
    row.project, row.costs, row.runIT, row.runNonIT, row.benefits, row.net, row.cumulative, row.present,
  ].every(Number.isFinite);
}

export function simulationResult(plan: Plan, currency: string) {
  if (!plan.simulated) return;
  const { run, lockedTotals: totals } = plan;
  if (!totals && !run) return;
  const years = run?.years;
  return {
    totals, currency: run?.currency ?? currency,
    years: Array.isArray(years) && years.length && years.every(validYear) ? years : undefined,
  };
}
