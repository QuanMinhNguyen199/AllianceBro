// shortcut: hand-written until ppm-api exposes POST /portfolio/proposals. The API computes the scenario
// impact and owns the rules; these mirror PFDash so the demo answers the same way.

import type { CaseType, GovernanceCase, PortfolioDashboard, PortfolioProject } from "./dashboard-model";

export const scenarioKinds = ["STOP", "DEFER", "SWITCH"] as const;
export type ScenarioKind = (typeof scenarioKinds)[number];

// What the Portfolio Manager proposes. The defaults come from the project and every value can be edited.
export interface ProposalImpact {
  // EUR; a stop gives back the unspent budget, so it is negative
  costEur: number;
  // DEFER only
  scheduleDays: number;
  // not for SWITCH
  fteFreed: number;
}

export function defaultImpact(p: PortfolioProject, kind: ScenarioKind): ProposalImpact {
  return {
    costEur: kind === "STOP" ? Math.round(p.spent - p.budget) : 0,
    scheduleDays: kind === "DEFER" ? 365 : 0,
    fteFreed: kind === "SWITCH" ? 0 : Math.round(p.bookedFte * 10) / 10,
  };
}

// The values that are sent: a field the kind hides is reset, like PFDash.
export const proposedImpact = (kind: ScenarioKind, impact: ProposalImpact): ProposalImpact => ({
  costEur: impact.costEur,
  scheduleDays: kind === "DEFER" ? impact.scheduleDays : 0,
  fteFreed: kind === "SWITCH" ? 0 : impact.fteFreed,
});

export interface ImpactView {
  // STOP: EUR going back to Finance, and what the calculation gives when the value was adjusted
  budgetReturned: number;
  calculatedReturn: number;
  benefitsLost: number;
  // DEFER: the new planned end and the spend that moves to the next budget year
  newEnd: string | null;
  remainingSpend: number;
}

const addDays = (iso: string, days: number) => new Date(Date.parse(iso) + days * 86_400_000).toISOString().slice(0, 10);

// What the dialog shows for the entered values.
export function impactView(p: PortfolioProject, kind: ScenarioKind, impact: ProposalImpact): ImpactView {
  return {
    // 0 - x so an empty field shows 0, not -0
    budgetReturned: 0 - impact.costEur,
    calculatedReturn: Math.round(p.budget - p.spent),
    benefitsLost: kind === "STOP" ? p.benefitsPerYear : 0,
    newEnd: kind === "DEFER" && p.end ? addDays(p.end, impact.scheduleDays) : null,
    remainingSpend: Math.max(0, p.budget - p.spent),
  };
}

const boardCases: CaseType[] = ["STOP", "DEFER", "SWITCH"];

export type ProposalBlock = "closed" | "stopped" | "pending";

export function proposalBlock(p: PortfolioProject, governance: GovernanceCase[]): ProposalBlock | null {
  if (p.lifecycle === "CLOSED") return "closed";
  if (p.lifecycle === "STOPPED") return "stopped";
  return governance.some((g) => g.projectCode === p.code && g.status === "SUBMITTED" && boardCases.includes(g.type)) ? "pending" : null;
}

// Read by the Board decision screen (FE-04). Decisions refer to `id`, never to the project code, so a
// later proposal for the same project starts undecided.
export interface ProposalRecord {
  // PRJ-101-G01, PRJ-101-G02, ... per project, like the Canvas request key
  id: string;
  code: string;
  kind: ScenarioKind;
  // target portfolio, SWITCH only
  target: string | null;
  impact: ProposalImpact;
  note: string;
  // the Portfolio Manager who sent it
  by: string;
  at: string;
}

export type ProposalInput = Pick<ProposalRecord, "kind" | "target" | "impact" | "note">;

export function nextProposalId(records: ProposalRecord[], code: string) {
  const prefix = code + "-G";
  let last = 0;
  for (const record of records) {
    if (record.code !== code || !record.id.startsWith(prefix)) continue;
    const sequence = Number(record.id.slice(prefix.length));
    if (Number.isSafeInteger(sequence)) last = Math.max(last, sequence);
  }
  return prefix + String(last + 1).padStart(2, "0");
}

export type ProposalError = "target" | "cost" | "days" | "fte";

export function validateProposal(input: ProposalInput): ProposalError | null {
  const { kind, impact } = input;
  if (kind === "SWITCH" && !input.target) return "target";
  if (!Number.isFinite(impact.costEur)) return "cost";
  if (kind === "DEFER" && !(Number.isInteger(impact.scheduleDays) && impact.scheduleDays > 0)) return "days";
  return kind !== "SWITCH" && !(Number.isFinite(impact.fteFreed) && impact.fteFreed >= 0) ? "fte" : null;
}

// A proposal as the Board decision screen lists it.
export interface PortfolioProposal extends ProposalRecord {
  projectName: string;
  portfolio: string;
}

// Newest first; proposals for unknown projects are left out.
export function listProposals(records: ProposalRecord[], projects: PortfolioProject[]): PortfolioProposal[] {
  return records
    .flatMap((r) => {
      const p = projects.find((x) => x.code === r.code);
      return p ? [{ ...r, projectName: p.name, portfolio: p.portfolio }] : [];
    })
    .sort((a, b) => b.at.localeCompare(a.at));
}

const BOARD_LABEL: Record<ScenarioKind, string> = { STOP: "Stop", DEFER: "Defer", SWITCH: "Switch portfolio" };

// Adds this session's proposals (stored newest first) as cases waiting for the Board.
export function applyProposals(data: PortfolioDashboard, records: ProposalRecord[]): PortfolioDashboard {
  const cases: GovernanceCase[] = records.flatMap((r) => {
    const p = data.projects.find((x) => x.code === r.code);
    if (!p) return [];
    const target = r.kind === "SWITCH" && r.target ? `→ ${r.target}. ` : "";
    return [{ id: r.id, submittedAt: r.at.slice(0, 10), projectCode: r.code, projectName: p.name, type: r.kind, status: "SUBMITTED", comment: `${target}${r.note.trim()}`.trim() }];
  });
  if (!cases.length) return data;
  const { governance } = data.summary;
  return {
    ...data,
    summary: { ...data.summary, governance: { ...governance, waiting: governance.waiting + cases.length, board: governance.board + cases.length } },
    boardWaiting: [...data.boardWaiting, ...cases.map((c) => `${BOARD_LABEL[c.type as ScenarioKind]} ${c.projectCode}`)],
    governance: [...cases, ...data.governance],
  };
}

// Project the Board result onto the existing queue without removing the original proposal or reusing its id.
export function applyBoardResults(data: PortfolioDashboard, decisions: Record<string, { result: "confirm" | "reject" }>): PortfolioDashboard {
  let processed = 0;
  const governance = data.governance.map((item): GovernanceCase => {
    const decision = decisions[item.id];
    if (!decision || item.status !== "SUBMITTED" || !boardCases.includes(item.type)) return item;
    processed++;
    return { ...item, status: decision.result === "confirm" ? "DECIDED" : "WITHDRAWN" };
  });
  if (!processed) return data;
  const counts = data.summary.governance;
  return {
    ...data, governance,
    summary: { ...data.summary, governance: { ...counts, waiting: counts.waiting - processed, board: counts.board - processed } },
    boardWaiting: governance.filter(g => g.status === "SUBMITTED" && boardCases.includes(g.type))
      .map(g => BOARD_LABEL[g.type as ScenarioKind] + " " + g.projectCode),
  };
}

// What a Board confirmation does to the project, like GateBrd: a stop makes it STOPPED and a deferral
// DEFERRED. Canvas marks a switch "Switched portfolio"; the web moves the project to the target portfolio.
export function confirmedProject(p: PortfolioProject, proposal: Pick<ProposalRecord, "kind" | "target">): PortfolioProject {
  if (proposal.kind === "STOP") return { ...p, lifecycle: "STOPPED", phase: "STOPPED" };
  if (proposal.kind === "DEFER") return { ...p, lifecycle: "DEFERRED", phase: "DEFERRED" };
  return proposal.target ? { ...p, portfolio: proposal.target } : p;
}

// Records saved before proposals had an id and an impact are dropped.
export function readProposals(raw: string | null): ProposalRecord[] {
  if (!raw) return [];
  try {
    const data: unknown = JSON.parse(raw);
    if (!Array.isArray(data)) return [];
    const ids = new Set<string>();
    return data.filter((r): r is ProposalRecord => {
      if (!r || typeof r.code !== "string" || !r.code || typeof r.id !== "string" || !r.id.startsWith(r.code + "-G") ||
        ids.has(r.id) || !scenarioKinds.includes(r.kind) || typeof r.at !== "string" || !Number.isFinite(Date.parse(r.at)) ||
        typeof r.note !== "string" || typeof r.by !== "string" || !(r.target === null || typeof r.target === "string") ||
        !r.impact || validateProposal(r)) return false;
      ids.add(r.id);
      return true;
    });
  } catch {
    return [];
  }
}
