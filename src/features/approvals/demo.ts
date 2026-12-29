import { simulatedPlan } from "@/features/business-cases/simulation-snapshot";
import { samples, type GateLine } from "./gate-fixtures";
import { demoForm } from "@/features/business-cases/demo";
import type { SavedDraft } from "@/features/business-cases/model";
import { emptyPlan } from "@/features/business-cases/plan";
import type { InboxRow } from "@/features/demands/model";
import type { Snapshot } from "./workflow";

// Local examples only. Real amounts, gate assignments and deadlines come from the API.
export function demoSubmittedAt(row: InboxRow) {
  return row.code === "DEM-261224-TEST01" && row.revision === 3 ? Date.UTC(2026, 11, 24, 5) : undefined;
}

export function submission(row: InboxRow, saved?: SavedDraft): Snapshot {
  const project = { id: row.code, code: row.code, name: row.name, scope: row.portfolio, deliverables: "",
    start: "2027-01-01", end: "2027-12-31", manager: row.owner };
  const sample = samples[[row.code, row.revision, 1].join(":")];
  return {
    revision: row.revision, form: saved?.form ?? (row.code === "DEM-261224-TEST01" ? { ...demoForm(row), sponsor: row.owner } : demoForm(row)),
    submittedAt: saved?.submittedAt ?? demoSubmittedAt(row) ?? row.created, decision: saved?.decision, ownerDecision: saved?.ownerDecision,
    financeDecision: saved?.financeDecision, boardDecision: saved?.boardDecision, round: saved?.round,
    plan: saved?.plan ?? simulatedPlan({
      ...emptyPlan, projects: [project], simulated: true,
      resources: sample?.resources.map(([role, group, effort, rate, amount]) => ({
        id: role, project: row.code, group, role, amount: String(amount), rate: String(rate), effort: String(effort),
      })) ?? [{ id: "r1", project: row.code, group: "Engineering & Development",
        role: "Software Engineer", rate: "Senior · Vietnam", effort: "15" }],
      costs: sample?.lines?.costs.map(line => demoLine(line, row.code)) ?? [{ id: "c1", project: row.code, name: "Hosting", type: "hosting", amount: "3000", unit: "",
        classification: "it", recurrence: "annual", start: "2027-01-01", end: "2029-12-31" }],
      benefits: sample?.lines?.benefits.map(line => demoLine(line, row.code)) ?? [{ id: "b1", project: row.code, name: "Process automation", type: "saving", amount: "12000",
        unit: "", classification: "it", recurrence: "annual", start: "2027-01-01", end: "2029-12-31" }],
    }, row.currency, sample && { npv: sample.npv, project: sample.project, costs: sample.costs, benefits: sample.benefits, months: sample.months },
      sample ? "chatbot" : "standard"),
  };
}

export const dueDate = (at: number) => new Date(at + 3 * 86400000);

function demoLine(line: GateLine, project: string) {
  return { unit: "", ...line, id: line.name, project, classification: line.type === "services" ? "nonIT" : "it",
    start: "2027-01-01", end: line.recurrence === "once" ? "" : "2030-12-31" };
}

export function reviewedVersion(code: string, name: string, owner: string, revision: number) {
  const { form, plan } = submission({ code, name, owner, revision, currency: "EUR",
    status: "Validated", created: 0, portfolio: "Demo portfolio (made-up)" });
  return { form, plan: { ...plan, skipArchitecture: true } };
}
