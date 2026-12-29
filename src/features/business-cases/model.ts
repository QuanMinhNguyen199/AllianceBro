import { reviewStatus } from "@/features/approvals/review-state";
import type { BoardDecision, Decision, OwnerDecision, Snapshot } from "@/features/approvals/workflow";
import type { SolutionArchitecture } from "./architecture";
import type { Plan } from "./plan";
import { latestRows, type Demand, type InboxRow } from "@/features/demands/model";

export const steps = ["intake", "projects", "resources", "operational-cost", "benefits", "simulation", "review"] as const;

export const emptyForm = {
  name: "", owner: "", sponsor: "", domain: "", objective: "",
  portfolio: "", result: "", currency: "EUR", accounting: "VAS",
};
export type IntakeData = typeof emptyForm & { architecture?: SolutionArchitecture };
export type Field = keyof typeof emptyForm;
export const fields = Object.keys(emptyForm) as Field[];

export function missingFields(form: IntakeData) {
  return fields.filter((field) => field !== "result" && !form[field].trim());
}

export interface SavedDraft {
  code: string;
  created: number;
  form: IntakeData;
  plan?: Plan;
  submitted?: boolean;
  revision?: number;
  submittedAt?: number;
  decision?: Decision;
  ownerDecision?: OwnerDecision;
  financeDecision?: OwnerDecision;
  boardDecision?: BoardDecision;
  round?: number;
  history?: Snapshot[];
}

export function readDrafts(value: string | null): SavedDraft[] {
  try {
    const list = JSON.parse(value ?? "[]");
    if (!Array.isArray(list)) return [];
    return list.filter((item) => typeof item?.code === "string" && Number.isFinite(item.created)
      && (item.plan === undefined || (typeof item.plan?.reason === "string"
        && typeof item.plan.operating === "boolean" && typeof item.plan.simulated === "boolean"
        && ["projects", "phases", "resources", "costs", "benefits"].every((key) =>
          Array.isArray(item.plan[key]) && item.plan[key].every((row: { id: string }) => typeof row?.id === "string"))))
      && fields.every((field) => typeof item.form?.[field] === "string"));
  } catch {
    return [];
  }
}

export function mergeDrafts(initial: Demand[], drafts: SavedDraft[]) {
  const rows = new Map(initial.map((row) => [row.code, row]));
  for (const { code, created, form, submitted, revision, decision, ownerDecision, financeDecision, boardDecision, history } of drafts) {
    const current = rows.get(code);
    const original = current && latestRows([current])[0];
    if (!original && !code.startsWith("DM-LOCAL-")) continue;
    if (original && original.status !== "Draft" && !(original.status === "InReview" &&
      (decision || ownerDecision || history?.length))) continue;
    const { name, owner, portfolio, currency } = form;
    const latest = revision ?? original?.revision ?? 1;
    const versions = new Map(current?.versions.map((item) => [item.revision, item]));
    for (const entry of history ?? []) versions.set(entry.revision, { revision: entry.revision, status: "Returned" });
    const status = submitted ? reviewStatus({ decision, ownerDecision, financeDecision, boardDecision }) : "Draft";
    versions.set(latest, { revision: latest, status });
    rows.set(code, {
      code, name, owner, portfolio, currency, created: current?.created ?? created,
      versions: Array.from(versions.values()),
    });
  }
  return Array.from(rows.values());
}

type Query = Pick<URLSearchParams, "get">;
function filters(params: Query) {
  const query = new URLSearchParams();
  for (const key of ["q", "status", "page"]) {
    const value = params.get(key);
    if (value) query.set(key, value);
  }
  return query;
}

export function inboxUrl(params: Query) {
  const query = filters(params).toString();
  return query ? "/demands?" + query : "/demands";
}

export function caseUrl(params: Query, code?: string, step?: typeof steps[number]) {
  const query = filters(params);
  if (step) query.set("step", step);
  const path = code ? encodeURIComponent(code) + (step ? "/edit" : "") : "new";
  return "/business-cases/" + path + (query.size ? "?" + query : "");
}

export function canEdit(row: InboxRow | undefined, create: boolean) {
  return create && (!row || row.status === "Draft");
}
