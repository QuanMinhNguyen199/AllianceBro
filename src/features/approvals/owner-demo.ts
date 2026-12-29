import { samples } from "./gate-fixtures";
import { simulatedPlan } from "@/features/business-cases/simulation-snapshot";
import { homeVersion, retentionVersion } from "./finance-demo";
import { reviewedVersion } from "./demo";
import type { ReviewRequest } from "./approval-queue";

// Display-only history. Multiple rounds can refer to the same version.
const cases = [
  ["0005", "Customer Retention & Loyalty Uplift", "Đặng Quang Quốc Toàn"],
  ["0004", "Customer Experience Foundation", "Julian Moreau"],
  ["0006", "Home Claims Fast Track", "Julian Moreau"],
  ["0008", "Digital Claims Intake", "Julian Moreau"],
  ["0001", "Regulatory Resilience Program", "Helena Marchetti"],
  ["0002", "Financial Controls Integrity", "Richard Hensley"],
  ["0010", "Policy Administration Renewal", "Trần Minh Trí"],
  ["0012", "QA E2E Claims Automation 1", "Trần Minh Trí"],
];

const rounds = [
  [0, 2, "11-06"], [0, 3, "11-05"], [1, 2, "11-27"], [2, 2, "12-02"], [0, 4, "11-10"],
  [3, 2, "12-02"], [4, 2, "11-11"], [5, 2, "11-20"], [6, 2, "11-12"], [7, 1, "11-18"],
  [1, 3, "12-03"], [2, 3, "12-04"], [3, 3, "12-05"], [4, 3, "12-06"], [5, 3, "12-07"],
  [6, 3, "12-08"], [7, 2, "12-09"], [1, 4, "12-10"], [2, 4, "12-11"], [3, 4, "12-12"],
  [4, 4, "12-13"], [5, 4, "12-14"], [6, 4, "12-15"], [7, 3, "12-16"], [7, 4, "12-17"],
] as const;

export const ownerHistory: ReviewRequest[] = rounds.map(([index, round, date], i) => {
  const [id, name, owner] = cases[index];
  const code = "DEM-2026-" + id;
  const { plan, form } = index === 0 ? retentionVersion(code, name, owner) : reviewedVersion(code, name, owner, 1);
  const at = Date.parse("2026-" + date + (i === 0 ? "T07:24:00Z" : i === 2 ? "T03:28:00Z" : "T08:00:00Z"));
  const dueAt = i === 0 ? Date.UTC(2026, 10, 10) : i === 2 ? Date.UTC(2026, 10, 11) : Date.UTC(2026, 11, 3 + i, 8);
  const returned = samples[[code, 1, round].join(":")];
  const sponsor = i === 0 ? "Nadia Petrov" : i === 2 ? "Isabella Conti" : "";
  const comment = i === 0 ? "Re-trigger test for enriched Finance Gate approval" : i === 2 ? "Return" : "";
  return {
    code: "DEM-2026-" + id, revision: 1, round, dueAt, submittedAt: at - 86400000,
    plan: i === 2 ? simulatedPlan({ ...plan, costs: [], benefits: [],
      resources: returned.resources.map(([role, group, effort, rate, amount]) => ({
        id: role, project: code, role, group, effort: String(effort), rate: String(rate), amount: String(amount),
      })),
    }, form.currency, { npv: returned.npv, project: returned.project, costs: returned.costs, benefits: returned.benefits })
      : index === 2 && round === 2 ? homeVersion(plan) : plan,
    form: { ...form, sponsor: sponsor || form.sponsor },
    ownerDecision: { at, reviewer: owner, result: i === 2 ? "returned" : "approved", comment },
    ...(i === 0 ? {
      financeDecision: { reviewer: "Trần Minh Trí", at: at + 8 * 60000, result: "approved" as const, comment: "Approved" },
      boardDecision: { reviewer: "Nguyễn Thị Tú Anh", at: at + 22 * 60000, result: "approved" as const, comment: "" },
    } : {}),
  };
});
