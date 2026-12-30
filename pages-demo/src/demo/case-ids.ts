import { architectureDemo } from "@/features/approvals/architecture-demo";
import { financeDemo } from "@/features/approvals/finance-demo";
import { buildDemoDemands } from "@/features/demands/demo";

export function caseIds() {
  const { demands } = financeDemo(architectureDemo(buildDemoDemands(), []), []);
  return ["local", ...new Set(demands.map(({ code }) => code))].map((id) => ({ id }));
}
