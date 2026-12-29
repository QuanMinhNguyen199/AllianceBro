import { simulationInputs } from "@/features/business-cases/simulation-snapshot";
import { readiness, type Plan } from "@/features/business-cases/plan";
import type { IntakeData } from "@/features/business-cases/model";

type Version = { code: string; revision?: number; round?: number; form: IntakeData; plan?: Plan };

export const checks = ["runExists", "upToDate", "period", "selectedProject", "rates",
  "operatingLines", "benefitLines", "caseCurrency", "matchesPlan"] as const;

// The demo wizard invalidates simulated on input changes. Imported snapshots
// can still have a completed run that is stale or differs from the resource plan.
export function financeChecks(item: Version) {
  const { plan, form } = item;
  const run = plan?.simulated ? plan.run : undefined;
  const current = plan && simulationInputs(plan, form.currency);
  const period = plan?.horizon;
  const ready = plan && readiness(form, plan);
  const passed = {
    runExists: !!run,
    upToDate: !!run && run.inputs === current?.inputs,
    period: !!period && Number.isInteger(period.start) && Number.isInteger(period.end) && period.start < period.end,
    selectedProject: !!ready?.projects,
    rates: !!ready?.resources,
    operatingLines: !!ready?.["operational-cost"],
    benefitLines: !!ready?.benefits,
    caseCurrency: !!ready?.fx && run?.currency === form.currency && !!plan && [...plan.costs, ...plan.resources].every(
      line => line.currency == null || line.currency === form.currency),
    matchesPlan: !!run && run.resourceInputs === current?.resourceInputs,
  };
  return checks.map(key => ({ key, ok: passed[key] }));
}
