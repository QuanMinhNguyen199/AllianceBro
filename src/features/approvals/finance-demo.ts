import { simulatedPlan } from "@/features/business-cases/simulation-snapshot";
import type { SavedDraft } from "@/features/business-cases/model";
import { emptyForm } from "@/features/business-cases/model";
import { emptyPlan, type Plan } from "@/features/business-cases/plan";
import type { Demand } from "@/features/demands/model";
import { latestRows } from "@/features/demands/model";
import type { ReviewRequest } from "./approval-queue";
import { reviewedVersion, submission } from "./demo";

const seeds = [
  { original: "DM-033", code: "DEM-2026-0006", name: "Home Claims Fast Track", owner: "Julian Moreau", round: 2, day: 5 },
  { original: "DM-032", code: "BC-CLM-02", name: "Fraud detection uplift", owner: "Hendrik De Vries", round: 1, day: 25 },
];

// Reuse two in-review demo slots. Keep existing sessions with edited cases intact.
export function financeDemo(initial: Demand[], stored: SavedDraft[]) {
  const drafts = [...stored];
  const demands = initial.map((item) => {
    const seed = seeds.find((s) => s.original === item.code);
    if (!seed || stored.some((entry) => entry.code === item.code)) return item;
    const { code, name, owner, round, day } = seed;
    const demand = { ...item, code, name, owner, currency: "EUR" };
    if (!stored.some((entry) => entry.code === code)) {
      const at = Date.UTC(2026, 11, day - 3, 10, 29);
      const snapshot = submission(latestRows([demand])[0]);
      drafts.push({
        ...snapshot, form: { ...snapshot.form, sponsor: round === 2 ? "Isabella Conti" : snapshot.form.sponsor }, code, created: item.created, round, submitted: true, submittedAt: at - 86400000,
        plan: round === 2 ? homeVersion(snapshot.plan) : { ...snapshot.plan, skipArchitecture: true },
        ownerDecision: { result: "approved", at, reviewer: owner, comment: round === 2 ? "LGTM" : "" },
      });
    }
    return demand;
  });
  return { demands, drafts };
}

// The saved simulation predates a benefit change on Home Claims.
export function homeVersion(plan: Plan) {
  const current = { ...plan, skipArchitecture: true,
    benefits: [{ ...plan.benefits[0], name: "Claims savings", amount: "210000" },
      { ...plan.benefits[0], id: "b2", name: "Processing savings", amount: "160000" }] };
  const previous = simulatedPlan({ ...current, benefits: current.benefits.slice(0, 1) }, "EUR",
    { project: 186990, costs: 146250, benefits: 370000, npv: 14926, months: 12 }, "home");
  return { ...previous, benefits: current.benefits };
}

const cases = [
  ["DEM-2026-0005", "Customer Retention & Loyalty Uplift", "Đặng Quang Quốc Toàn"],
  ["DEM-2026-0001", "Regulatory Resilience Program", "Helena Marchetti"],
  ["DEM-2026-0010", "Policy Administration Renewal", "Trần Minh Trí"],
  ["DEM-2026-0012", "QA E2E Claims Automation 1", "Trần Minh Trí"],
  ["DEM-2026-0002", "Financial Controls Integrity", "Richard Hensley"],
  ["DEM-2026-0004", "Customer Experience Foundation", "Julian Moreau"],
  ["DEM-261124-011741", "E2E-2411 Arch Not Required", "Đặng Quang Quốc Toàn"],
  ["DEM-261125-172605", "Claims Self-Service Portal", "Đặng Quang Quốc Toàn"],
];

const rounds = [
  [0, 3, 6], [0, 2, 6], [0, 4, 10], [1, 2, 11], [2, 2, 12],
  [3, 1, 18], [4, 2, 20], [5, 2, 24], [6, 1, 26], [7, 1, 25],
  [1, 3, 28], [2, 3, 29], [3, 2, 30], [4, 3, 31], [5, 3, 32],
  [6, 2, 33], [7, 2, 34], [1, 4, 35], [2, 4, 36], [3, 3, 37],
];

export function retentionVersion(code: string, name: string, owner: string) {
  const project = { id: code, name: "Project Evergreen", code, manager: owner, start: "2026-01-01",
    end: "2027-12-31", scope: name, deliverables: "" };
  const line = (name: string, amount: string, type: string, start: string) => ({
    id: name, name, project: code, amount, type, start, classification: "it", unit: "",
    recurrence: type === "saving" ? "once" : "annual", end: type === "saving" ? "" : "2030-12-31",
  });
  const version = {
    form: { ...emptyForm, name, owner, sponsor: "Nadia Petrov", portfolio: "Customer Experience", domain: "P&C", objective: name },
    plan: {
      ...emptyPlan, simulated: true, skipArchitecture: true, projects: [project],
      lockedTotals: { project: 310250, costs: 147467, benefits: 530000, npv: 29260, months: 36 },
      resources: [
        ["Customer Success Consultant", "Senior", "35", "2070", "Non-IT"],
        ["Change Management Lead", "Medior", "85", "1518", "Non-IT"],
        ["Business/Systems Analyst", "Medior", "78.52", "1242", "IT"],
      ].map(([role, level, effort, rate, group], i) => ({
        amount: ["72450", "129030", "97520"][i],
        id: role, role: role + " - " + level, group, effort, rate, project: code,
      })),
      costs: [line("SUP - Ongoing run cost for Project Evergreen", "105800", "maintenance", "2027-01-01"),
        line("MAINT - System maintenance", "10000", "maintenance", "2026-01-01")],
      benefits: [line("Improved net revenue retention", "420000", "saving", "2028-01-01"),
        line("Lower support cost per account", "110000", "saving", "2027-01-01")],
    },
  };
  const { plan } = version;
  const previous = simulatedPlan({ ...plan, resources: plan.resources.map((r, i) =>
    i === 2 ? { ...r, effort: "80" } : r) }, version.form.currency, plan.lockedTotals, "retention");
  return { ...version, plan: { ...previous, resources: plan.resources } };
}

export const financeHistory: ReviewRequest[] = rounds.map(([index, round, day], i) => {
  const [code, name, owner] = cases[index];
  if (i === 0) {
    return {
      ...retentionVersion(code, name, owner),
      code, round, revision: 1, submittedAt: Date.UTC(2026, 10, 5), dueAt: Date.UTC(2026, 10, 8),
      ownerDecision: { result: "approved", at: Date.UTC(2026, 10, 5, 15, 49), reviewer: owner, comment: "hello anh" },
      financeDecision: { result: "approved", at: Date.UTC(2026, 10, 6, 6, 50), reviewer: "Trần Minh Trí", comment: "Re-trigger test for English card" },
    };
  }
  const at = Date.UTC(2026, 10, day, 8);
  return {
    code, round, revision: index === 5 ? 2 : 1, submittedAt: at - 86400000,
    dueAt: Date.UTC(2026, 10, 10 + i * 2, 8), ...(index === 0 ? retentionVersion(code, name, owner) : reviewedVersion(code, name, owner, index === 5 ? 2 : 1)),
    financeDecision: { at, result: "approved", comment: "", reviewer: "IT Finance Controller" },
  };
});
