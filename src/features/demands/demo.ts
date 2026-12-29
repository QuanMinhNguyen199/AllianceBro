import type { Demand, Status } from "./model";

const names = [
  "TEST-E2E-2412 V2 copy", "PPM Tool Platform", "Claims Document Hub",
  "Broker Commission Reconciliation", "Automated Subrogation Recovery", "Local Policy Servicing Portal",
  "Customer Identity Verification", "Digital Claims Intake", "Broker Self-Service",
  "Policy Renewal Automation", "Motor Claims Analytics", "Partner API Gateway",
  "Underwriting Workbench", "Customer claim communications", "Fraud Detection",
  "Policy Administration Upgrade", "Claims Data Warehouse", "Agency Sales Portal",
  "Cloud Migration", "Invoice Reconciliation", "Customer 360", "Mobile Claims Tracker",
  "Electronic Signatures", "Compliance Reporting", "Payment Gateway", "Document Retention",
  "Actuarial Data Quality", "Customer Consent", "Broker Onboarding", "Risk Reporting",
  "Data quality platform", "Service Desk", "Delivery Dashboard", "Premium Collection",
  "Data Access Review", "Digital Correspondence", "Claims Audit", "Renewal Notifications",
  "Customer Feedback", "Provider Directory",
];

export const portfolios = ["Claims Excellence", "IT Enablement", "Customer Experience"];
export const currencies = ["EUR", "USD", "VND"];
const owners = ["Trần Minh Trí", "Thien Pham", "Demo Business Owner", "Ethan Cole", "Ethan Cole", "Demo Business Owner"];

function demoStatus(index: number): Status {
  if (index < 4) return "Draft";
  if (index < 6) return "Validated";
  if (index < 9) return "InReview";
  if (index < 30) return "Validated";
  return "Draft";
}

export function buildDemoDemands(now = Date.now()): Demand[] {
  return names.map((name, index) => {
    const revision = [0, 2, 3].includes(index) ? 2 : 1;
    const versions = [{ revision, status: demoStatus(index) }];
    if (revision === 2) versions.push({ revision: 1, status: "Returned" });
    return {
      code: index === 13 ? "BC-CLM-03" : "DM-" + String(40 - index).padStart(3, "0"),
      name,
      owner: index === 30 ? "Demo Business Owner" : owners[index % owners.length],
      portfolio: index === 30 ? "Demo portfolio (made-up)" : portfolios[index < 6 ? Number(index === 1) : index % portfolios.length],
      currency: currencies[[0, 1, 0, 1, 0, 2][index] ?? index % currencies.length],
      created: now - (index === 0 ? 1 : index + 8) * 86400000,
      versions,
    };
  });
}
