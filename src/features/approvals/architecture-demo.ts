import { emptyForm, type SavedDraft } from "@/features/business-cases/model";
import { emptyPlan } from "@/features/business-cases/plan";
import { deliveryQuote } from "@/features/business-cases/plan-demo";
import type { Demand } from "@/features/demands/model";
import { blankChecks } from "./workflow";
import type { ReviewRequest } from "./review-queue";

const pendingCode = "DEM-261224-TEST01";
const reviewer = "Trần Minh Trí";

// Keep the existing demo slot and leave earlier saved sessions intact.
export function architectureDemo(initial: Demand[], stored: SavedDraft[]) {
  if (stored.some(item => item.code === "DM-034")) return initial;
  return initial.map(item => item.code !== "DM-034" ? item : {
    ...item, code: pendingCode, currency: "EUR", name: "TEST-E2E-2412 V2 copy", owner: reviewer,
    versions: [{ revision: 3, status: "InReview" as const }],
  });
}

const checks = blankChecks();
Object.values(checks).forEach(check => { check.checked = true; });
export const architectureExample: ReviewRequest = {
  code: "DEM-2026-0001", revision: 1, round: 2,
  submittedAt: Date.UTC(2026, 10, 11), dueAt: Date.UTC(2026, 10, 14),
  form: { ...emptyForm, name: "Regulatory Resilience Program", owner: "Helena Marchetti", sponsor: "David Okafor" },
  plan: emptyPlan,
  decision: { at: Date.UTC(2026, 10, 12), result: "fit", reviewer, checks, comment: "" },
};

type ResourceLine = { name: string; group: string; days: number; rate?: number; amount?: number };
const reviewedResources: ResourceLine[] = [
  { name: "vCISO/Security Director · Senior", group: "Non-IT", days: 26, rate: 2208, amount: 57408 },
  { name: "Security Architect/Engineer · Senior", group: "IT", days: 66, rate: 1564, amount: 103224 },
  { name: "ISO/SOC Readiness Assessor · Medior", group: "Non-IT", days: 58, rate: 1196, amount: 69368 },
  { name: "Delivery Manager/Scrum Master (Robotics) · Junior", group: "IT", days: 10, rate: 225, amount: 2250 },
  { name: "Data Privacy Counsel/SME · Senior", group: "Non-IT", days: 47, rate: 2392, amount: 112424 },
  { name: "Senior Privacy Consultant · Senior", group: "Non-IT", days: 134, rate: 1518, amount: 203412 },
  { name: "Data Mapping Analyst · Junior", group: "Non-IT", days: 86, rate: 874, amount: 75164 },
];

export function architectureCosts(item: ReviewRequest) {
  if (item === architectureExample) return {
    project: 623250, operating: 151800, resources: reviewedResources, currency: "EUR",
    costs: [
      { name: "SUP - Ongoing run cost for Project Sentinel (security operations)", recurrence: "annual", amount: 87400 },
      { name: "SUP - Ongoing run cost for Project Aegis (privacy operations)", recurrence: "annual", amount: 64400 },
    ],
  };
  if (item.code === pendingCode && item.revision === 3) return {
    project: 175320, operating: 67500, currency: "EUR",
    resources: [{ name: "Software Engineer · Senior", group: "IT", days: 146, amount: 175320 }] as ResourceLine[],
    costs: [{ name: "Hosting", recurrence: "annual", amount: 67500 }],
  };
  const { resources, costs, operating } = item.plan;
  const currency = item.form.currency;
  return {
    currency, project: currency === "EUR" ? deliveryQuote(resources) : undefined,
    operating: !operating ? 0 : costs.length === 1 ? Number(costs[0].amount) : undefined,
    resources: resources.map((r): ResourceLine => ({
      name: r.role + " · " + r.rate, group: r.group, days: Number(r.effort),
      amount: currency === "EUR" ? deliveryQuote([r]) : undefined,
    })),
    costs: costs.map(c => ({ name: c.name, recurrence: c.recurrence, amount: Number(c.amount) })),
  };
}
