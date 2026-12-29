// UI-side rules of the weekly status report form, mirroring the Canvas app. The suggestion comes from the
// API (GET /projects/{code}/status-reports/suggestion); the API validates again on publish.

import type { Rag } from "./model";
import type { RagSet } from "./status-model";

export interface ReportSuggestion {
  week: number;
  periodStart: string;
  periodEnd: string;
  rag: RagSet;
  plannedProgress: number;
  actualProgress: number;
  lateMilestones: number;
  highRisks: number;
  pendingBookings: number;
  forecastRatio: number;
  approvedBudget: number;
  actualCost: number;
  suggestedEac: number;
}

export interface ReportForm {
  rag: Record<keyof RagSet, Rag>;
  summary: string;
  achievements: string;
  nextPriorities: string;
  rationale: string;
  eac: number | null;
}

export type ReportError = "rationale" | "summary" | "achievements" | "nextPriorities";

// Required when a status is Amber or Red, or Overall differs from the suggestion.
export function rationaleRequired(form: ReportForm, suggestion: ReportSuggestion): boolean {
  return Object.values(form.rag).some((r) => r !== "GREEN") || form.rag.overall !== (suggestion.rag.overall ?? "GREEN");
}

export function validatePublish(form: ReportForm, suggestion: ReportSuggestion): ReportError | null {
  if (rationaleRequired(form, suggestion) && !form.rationale.trim()) return "rationale";
  if (!form.summary.trim()) return "summary";
  if (!form.achievements.trim()) return "achievements";
  if (!form.nextPriorities.trim()) return "nextPriorities";
  return null;
}

export type OpenBlock = "closed" | "alreadyPublished" | null;

// A closed project needs no report; one published report per ISO week unless a draft is open.
export function reportBlock(closed: boolean, publishedThisWeek: boolean, hasDraft: boolean): OpenBlock {
  if (closed) return "closed";
  if (publishedThisWeek && !hasDraft) return "alreadyPublished";
  return null;
}

// Benefit KPI actuals accept a decimal comma, like the Canvas app.
export function parseActual(raw: string): number | null {
  const text = raw.trim().replace(/\s/g, "").replace(",", ".");
  if (!/^-?\d+(\.\d+)?$/.test(text)) return null;
  return Number(text);
}

// ---------- Demo writes (stand in for POST /projects/{code}/status-reports and PATCH benefits) ----------

export interface ReportRecord {
  code: string;
  week: number;
  status: "DRAFT" | "PUBLISHED";
  form: ReportForm;
  at: string;
}

export interface BenefitRecord {
  code: string;
  benefitId: string;
  actual: number;
  note: string;
  at: string;
}

function readList<T>(raw: string | null, keys: string[]): T[] {
  if (!raw) return [];
  try {
    const data: unknown = JSON.parse(raw);
    return Array.isArray(data) ? data.filter((d): d is T => !!d && typeof d === "object" && keys.every((k) => k in d)) : [];
  } catch {
    return [];
  }
}

export const readReports = (raw: string | null) => readList<ReportRecord>(raw, ["code", "week", "status", "form"]);
export const readBenefits = (raw: string | null) => readList<BenefitRecord>(raw, ["code", "benefitId", "actual"]);
