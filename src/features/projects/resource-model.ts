// shortcut: hand-written until ppm-api publishes openapi.json, then move to api-types.
// Demand, capacity, shortfall (person-days), costs and load are computed by the API for the selected period.

import type { Candidate } from "./booking-request";

export const reportingPeriods = ["FULL", "UPCOMING", "ELAPSED"] as const;
export type ReportingPeriod = (typeof reportingPeriods)[number];
// The coverage matrix shows months or weeks; the profile chart stays monthly, like PMRes.
export const coverageScales = ["MONTH", "WEEK"] as const;
export type CoverageScale = (typeof coverageScales)[number];
export type RoleFilter = "ALL" | "GAPS" | "OUTSIDE_BC";
export type RoleKind = "ROLE" | "UNASSIGNED" | "OUTSIDE_BC";

export interface CoverageCell {
  demand: number;
  capacity: number;
  shortfall: number;
  // Business Case estimated effort and pending booking requests in the same period
  estimate: number;
  pending: number;
}

// A matrix column: a month or a week, clipped to the reporting period.
export interface CoveragePeriod {
  start: string;
  end: string;
  elapsed: boolean;
}

export interface RoleCoverage {
  id: string;
  role: string;
  seniority: string | null;
  kind: RoleKind;
  // aligned with ProjectResources.periods
  cells: CoverageCell[];
  totalShortfall: number;
}

export interface EffortRow {
  id: string;
  role: string;
  seniority: string | null;
  businessCaseEffort: number;
  currentEffort: number;
  effortVariance: number;
  dayRate: number;
  businessCaseCost: number;
  currentCost: number;
  costVariance: number;
}

export interface TeamMember {
  id: string;
  person: string;
  role: string | null;
  external: boolean;
  dayRate: number;
  tasks: number;
  openTasks: number;
  assignedDays: number;
  // 0..n, above 1 means overloaded in the next 90 days across all projects
  load: number;
  // percent booked on this project, null when not booked
  bookedHere: number | null;
}

export interface Booking {
  id: string;
  person: string;
  role: string | null;
  external: boolean;
  allocation: number;
  adjustedByRm: boolean;
  from: string;
  until: string | null;
  endsBeforeProject: boolean;
  status: "CONFIRMED" | "PENDING" | "DECLINED";
  // Resource Manager note: adjustment or decline reason
  note?: string;
}

export interface ProjectResources {
  period: ReportingPeriod;
  scale: CoverageScale;
  deliveryMethod: string;
  planSource: "PLAN" | "BUSINESS_CASE";
  businessCaseEffort: number;
  projectEnd: string;
  // monthly, for the profile chart whatever the scale
  months: string[];
  profile: { demand: number; capacity: number; estimate: number }[];
  // matrix columns, aligned with roles[].cells and rolesTotal
  periods: CoveragePeriod[];
  kpis: { coverage: number | null; demand: number; estimate: number; capacity: number; shortfall: number };
  roles: RoleCoverage[];
  rolesTotal: CoverageCell[];
  largestShortfall: { start: string; end: string; shortfall: number } | null;
  attention: { role: string; uncovered: number; outsideBc: boolean }[];
  reconciliation: { outsideBc: { role: string; days: number }[]; pendingRequests: number; showElapsed: boolean };
  effort: EffortRow[];
  effortTotal: Omit<EffortRow, "id" | "role" | "seniority" | "dayRate">;
  team: TeamMember[];
  bookings: Booking[];
  bookingsEndingEarly: number;
  // people the PM can request, and the roles in the Business Case estimate
  candidates: Candidate[];
  estimateRoles: string[];
}

const GAP_THRESHOLD = 0.05;

export function filterRoles(roles: RoleCoverage[], filter: RoleFilter): RoleCoverage[] {
  if (filter === "GAPS") return roles.filter((r) => r.totalShortfall > GAP_THRESHOLD);
  if (filter === "OUTSIDE_BC") return roles.filter((r) => r.kind === "OUTSIDE_BC");
  return roles;
}

export type CoverageBand = "NO_DEMAND" | "COVERED" | "UP_TO_25" | "UP_TO_60" | "OVER_60";

// Share of demand not covered by confirmed bookings, in the heatmap's five bands.
export function coverageBand(cell: CoverageCell): CoverageBand {
  if (cell.demand <= GAP_THRESHOLD) return "NO_DEMAND";
  const share = cell.shortfall / cell.demand;
  if (share <= 0.001) return "COVERED";
  if (share <= 0.25) return "UP_TO_25";
  if (share <= 0.6) return "UP_TO_60";
  return "OVER_60";
}

export const hasGap = (value: number) => value > GAP_THRESHOLD;

export const unusedCapacity = (cell: CoverageCell) => Math.max(0, cell.capacity - cell.demand);

// The matrix shows 12 months or 8 weeks at a time, like PMRes. Totals still cover every period.
export function coveragePage(count: number, scale: CoverageScale, page: number) {
  const size = scale === "WEEK" ? 8 : 12;
  const pages = Math.max(1, Math.ceil(count / size));
  const current = Math.min(Math.max(0, page), pages - 1);
  return { page: current, pages, from: current * size, to: Math.min(count, (current + 1) * size) };
}

// The detailed view adds these rows under each role.
export const detailRows = ["ESTIMATE", "DEMAND", "CAPACITY", "PENDING", "UNUSED"] as const;
export type DetailRow = (typeof detailRows)[number];

export function detailValue(cell: CoverageCell, row: DetailRow): number {
  if (row === "ESTIMATE") return cell.estimate;
  if (row === "DEMAND") return cell.demand;
  if (row === "CAPACITY") return cell.capacity;
  return row === "PENDING" ? cell.pending : unusedCapacity(cell);
}
