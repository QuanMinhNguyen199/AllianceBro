import { reviewState } from "@/features/approvals/review-state";
import { blankChecks, type Snapshot } from "@/features/approvals/workflow";
import { submission } from "@/features/approvals/demo";
import type { InboxRow } from "@/features/demands/model";
import type { SavedDraft } from "./model";
import type { Plan } from "./plan";
import { simulatedPlan } from "./simulation-snapshot";

const time = (minute: number) => Date.UTC(2026, 11, 6, 15, minute);
const reviewer = "Đặng Quang Quốc Toàn";
const assignments = [
  { at: time(37), by: "Trần Minh Trí", due: "2026-12-09" },
  { at: time(38), by: "Ethan Cole", due: "2026-12-11" },
  { at: time(39), by: "Trần Minh Trí", due: "2026-12-09" },
  { at: time(40), by: "Nguyễn Thị Tú Anh", due: "2026-12-11" },
];

// Illustrative input lines for the locked EUR run, not a client-side pricing model.
function recoveryInputs(project: string): Pick<Plan, "resources" | "costs" | "benefits"> {
  const launch = { project, unit: "", recurrence: "once", start: "2027-10-01", end: "" };
  const annual = { project, unit: "", recurrence: "annual", start: "2028-01-01", end: "2030-12-31" };
  return {
    resources: [
      { id: "r1", project, group: "Engineering & Development", role: "Solution Architect",
        rate: "Senior · Germany", effort: "140", amount: "109200" },
      { id: "r2", project, group: "Engineering & Development", role: "Software Engineer",
        rate: "Senior · Vietnam", effort: "136", amount: "43520" },
      { id: "r3", project, group: "Testing & Quality Assurance", role: "QA Engineer",
        rate: "Senior · Vietnam", effort: "92", amount: "29440" },
    ],
    costs: [
      { ...launch, id: "c1", name: "Hosting setup", type: "hosting", classification: "it", amount: "7500" },
      { ...launch, id: "c2", name: "Launch training", type: "services", classification: "nonIT", amount: "2000" },
      { ...annual, id: "c3", name: "Hosting", type: "hosting", classification: "it", amount: "36000" },
      { ...annual, id: "c4", name: "Operations support", type: "services", classification: "nonIT", amount: "9000" },
    ],
    benefits: [
      { ...annual, id: "b1", name: "Process automation", type: "saving", classification: "it", amount: "150000" },
    ],
  };
}

export function validatedVersion(row: InboxRow, saved?: SavedDraft) {
  const snapshot = submission(row, saved);
  const sample = !saved && row.code === "DM-036" && row.revision === 1 && row.currency === "EUR";
  if (sample) {
    const project = {
      ...snapshot.plan.projects[0], code: "PC-01014", name: "Subrogation Recovery Automation",
      manager: "Marie Laurent", start: "2027-02-01", end: "2027-09-30",
    };
    snapshot.plan = { ...snapshot.plan, projects: [project], ...recoveryInputs(project.id) };
    snapshot.plan.phases = [
      ["Prepare environment", project.start, "2027-04-22"],
      ["Deployment & testing", "2027-04-23", "2027-09-29"],
      ["Handover", project.end, project.end],
    ].map(([name, start, end], i) => ({
      name, start, end, project: project.id, id: String(i + 1), order: String(i + 1), parent: "", milestone: "no",
    }));
    snapshot.submittedAt = time(37);
    const checks = blankChecks();
    Object.values(checks).forEach(check => { check.checked = true; });
    snapshot.decision = { at: time(38), result: "fit", reviewer, checks,
      comment: "Fits the approved cloud standards. Recovery platform integrates with the claims core through the existing API gateway." };
    snapshot.ownerDecision = { at: time(39), result: "approved", reviewer,
      comment: "Business value and ownership confirmed. Recovery team is accountable for the benefit." };
    snapshot.financeDecision = { at: time(40), result: "approved", reviewer,
      comment: "Data quality complete, cost centre confirmed. Cost and benefit lines reconcile to the simulation." };
    snapshot.boardDecision = { at: time(40), result: "approved", reviewer,
      comment: "Approved: positive NPV, payback inside the planning horizon, aligned with the Claims Excellence portfolio." };
  } else if (!saved) {
    snapshot.plan = { ...snapshot.plan, simulated: false, run: undefined, lockedTotals: undefined };
  }
  const totals = sample ? { project: 182160, costs: 144500, benefits: 450000, npv: 66586 }
    : snapshot.plan.simulated ? snapshot.plan.lockedTotals : undefined;
  if (sample) snapshot.plan = simulatedPlan(snapshot.plan, snapshot.form.currency, totals, "recovery");
  return { snapshot, totals, events: sample || saved?.submittedAt != null ? approvalEvents(snapshot, sample) : [] };
}

type Gate = ReturnType<typeof reviewState>["stages"][number]["gate"];
type Event = { at: number; gate?: Gate; by: string; due?: string; comment?: string; conditional?: boolean };

function approvalEvents(snapshot: Snapshot, sample: boolean) {
  const events: Event[] = [{ at: snapshot.submittedAt, by: "—" }];
  reviewState(snapshot).stages.forEach(({ gate, decision }, i) => {
    if (sample) events.push({ gate, ...assignments[i] });
    if (decision) events.push({ gate, at: decision.at, by: decision.reviewer, comment: decision.comment,
      conditional: decision.result === "conditional" || decision.result === "approvedWithConditions" });
  });
  return events.reverse().sort((a, b) => b.at - a.at);
}

export type ValidatedVersion = ReturnType<typeof validatedVersion>;
