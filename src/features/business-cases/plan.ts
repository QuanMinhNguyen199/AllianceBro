import type { SimulationYear, exampleYears } from "./simulation-years";
import { budgetCurrencies, costTypes, rates } from "./plan-demo";
import { missingFields, type IntakeData, type steps } from "./model";

export type Step = typeof steps[number];
export type Project = {
  id: string; code: string; name: string; scope: string; deliverables: string;
  start: string; end: string; manager: string;
};
export type Phase = {
  id: string; project: string; name: string; start: string; end: string;
  order: string; milestone: string; parent: string;
};
export type Resource = { id: string; project: string; group: string; role: string; rate: string; effort: string; amount?: string; currency?: string };
export type Line = {
  currency?: string;
  id: string; project: string; name: string; type: string; amount: string;
  classification: string; recurrence: string; start: string; end: string; unit: string;
};
export interface Plan {
  projects: Project[];
  phases: Phase[];
  resources: Resource[];
  costs: Line[];
  benefits: Line[];
  operating: boolean;
  reason: string;
  simulated: boolean;
  horizon?: { start: number; end: number };
  run?: { currency: string; inputs: string; resourceInputs: string; forecast?: keyof typeof exampleYears; years?: SimulationYear[] };
  lockedTotals?: { project: number; costs: number; benefits: number; npv: number; months?: number };
  skipArchitecture?: boolean;
}
export const emptyPlan: Plan = {
  projects: [], phases: [], resources: [], costs: [], benefits: [],
  horizon: { start: 2026, end: 2030 }, operating: true, reason: "", simulated: false,
};

export interface StepProps {
  plan: Plan;
  data: IntakeData;
  update: (change: Partial<Plan>) => void;
  locked: boolean;
}

export function replaceItem<T extends { id: string }>(rows: T[], value: T) {
  return rows.some((row) => row.id === value.id)
    ? rows.map((row) => row.id === value.id ? value : row)
    : [...rows, value];
}

export function samplePhases(project: Project, labels: string[]): Phase[] {
  const start = Date.parse(project.start);
  const days = (Date.parse(project.end) - start) / 86400000 + 1;
  const date = (day: number) => new Date(start + day * 86400000).toISOString().slice(0, 10);
  return labels.map((name, i) => {
    const first = Math.floor(days * i / labels.length);
    const last = Math.max(first, Math.floor(days * (i + 1) / labels.length) - 1);
    return {
      id: crypto.randomUUID(), project: project.id, name, start: date(first), end: date(last),
      order: String(i + 1), milestone: "no", parent: "",
    };
  });
}

export function invalidParent(phase: Phase, phases: Phase[]) {
  const seen = new Set([phase.id]);
  let parent = phase.parent;
  while (parent) {
    const item = phases.find((entry) => entry.id === parent && entry.project === phase.project);
    if (!item || seen.has(parent)) return true;
    seen.add(parent);
    parent = item.parent;
  }
  return false;
}

const positive = (value: string) => Number.isFinite(+value) && +value > 0;
export function validCandidate(p: Project) {
  return !!(p.name?.trim() && p.scope?.trim() && p.start && p.end && p.start <= p.end);
}

export function readiness(data: IntakeData, plan: Plan) {
  const validLine = (r: Line) => !!(r.name?.trim() && r.type && positive(r.amount) &&
    r.start && (!r.end || (r.recurrence !== "once" && r.end >= r.start)) &&
    (!r.project || plan.projects.some((p) => p.id === r.project)) &&
    (r.type === "kpi" ? r.unit : ["it", "nonIT"].includes(r.classification)));
  const resources = plan.resources.length > 0 && plan.resources.every((line) =>
    (rates.some((r) => r.name === line.rate) || positive(line.rate)) && positive(line.effort) && plan.projects.some((p) => p.id === line.project));
  return {
    intake: missingFields(data).length === 0,
    projects: plan.projects.some(validCandidate),
    fx: budgetCurrencies.includes(data.currency),
    resources,
    "operational-cost": plan.operating ? plan.costs.length > 0 && plan.costs.every((r) =>
      validLine(r) && costTypes[r.classification === "it" ? "it" : "nonIT"].some((type) => type === r.type))
      : !plan.costs.length && !!plan.reason.trim(),
    benefits: plan.benefits.length > 0 && plan.benefits.every(validLine),
    simulation: plan.simulated,
  };
}

export function readyToRun(data: IntakeData, plan: Plan) {
  return Object.values(readiness(data, { ...plan, simulated: true })).every(Boolean);
}

export function readyToSubmit(data: IntakeData, plan: Plan) {
  return plan.simulated && readyToRun(data, plan);
}
