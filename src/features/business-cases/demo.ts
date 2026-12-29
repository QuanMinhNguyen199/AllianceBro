import type { InboxRow } from "@/features/demands/model";
import { emptyForm, type IntakeData } from "./model";

export const units: Record<string, string> = {
  "Demo Business Owner": "Vietnam entity",
  "Trần Minh Trí": "Vietnam entity",
  "Thien Pham": "IT",
  "Ethan Cole": "Claims",
};

export { approvalRoute, canSkipArchitecture, route } from "@/features/approvals/route-demo";

export function demoForm(row?: InboxRow): IntakeData {
  if (!row) return emptyForm;
  const { name, owner, portfolio, currency } = row;
  return {
    ...emptyForm, name, owner, portfolio, currency,
    sponsor: "Demo Sponsor", domain: "P&C",
    objective: name === "Data quality platform"
      ? "Improve data quality for reporting (demo)."
      : "Improve service delivery for " + name + " (demo).",
  };
}
