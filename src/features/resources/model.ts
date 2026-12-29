// shortcut: hand-written until ppm-api publishes openapi.json, then move to api-types.
// Weekly loads, FTE figures, peaks, costs and remaining budgets are computed by the API.

// ---------- Resource dashboard ----------

export interface PersonLoad {
  id: string;
  name: string;
  role: string;
  external: boolean;
  // work regime %, 0 means no capacity
  capacity: number;
  // booked % per week, aligned with ResourceDashboard.weeks
  weeks: number[];
  peak: number;
  pending: number;
}

export interface PersonBooking {
  id: string;
  personId: string;
  projectCode: string;
  projectName: string;
  // null while the project is running
  stoppedLifecycle: "STOPPED" | "CLOSED" | null;
  allocation: number;
  from: string;
  to: string;
  status: "CONFIRMED" | "PENDING";
  personDays: number | null;
}

export type RoleAction = "SOURCE_EXTERNALLY" | "SHORT" | "SPARE" | "BALANCED";

export interface RoleCapacity {
  role: string;
  people: number;
  supply: number;
  demand: number;
  gap: number;
  action: RoleAction;
}

export type AttentionKind = "OVERALLOCATED" | "ROLE_SHORTAGE" | "RELEASE_REVIEW" | "NO_CAPACITY" | "DECISION_DUE" | "ROLLING_OFF";

export type ExceptionKind = "OVERALLOCATION" | "NO_CAPACITY" | "RELEASE_REVIEW";

export interface ResourceDashboard {
  weekStart: string;
  weekOptions: string[];
  weeks: string[];
  pendingRequests: number;
  kpis: {
    capacityFte: number;
    people: number;
    internal: number;
    external: number;
    bookedFte: number | null;
    utilisation: number;
    pendingFte: number;
    gapFte: number;
    shortRoles: number;
    emptyRoles: number;
    overAllocated: number;
    spareThisWeek: number;
  };
  stoppedProjects: { codes: string[]; people: number };
  chart: { capacityFte: number; confirmed: number[]; pendingFte: number; unbookedFte: number };
  attention: { kind: AttentionKind; text: string }[];
  people: PersonLoad[];
  bookings: PersonBooking[];
  roles: RoleCapacity[];
  rollingOff: { id: string; person: string; projectCode: string; projectName: string; allocation: number; ends: string }[];
  exceptions: { id: string; kind: ExceptionKind; subject: string; detail: string }[];
}

export type LoadBand = "NONE" | "OK" | "HIGH" | "OVER" | "NO_CAPACITY";

// Green up to 80% of capacity, amber up to 100%, red above (the dashboard's rule; Booking Requests uses ≥80%).
export function loadBand(booked: number, capacity: number): LoadBand {
  if (capacity <= 0) return "NO_CAPACITY";
  if (booked <= 0) return "NONE";
  const share = booked / capacity;
  if (share <= 0.8) return "OK";
  if (share <= 1) return "HIGH";
  return "OVER";
}

export type SourceFilter = "ALL" | "INTERNAL" | "EXTERNAL";

export function filterPeople(people: PersonLoad[], search: string, role: string, source: SourceFilter): PersonLoad[] {
  const q = search.trim().toLowerCase();
  return people
    .filter(
      (p) =>
        (!q || p.name.toLowerCase().includes(q) || p.role.toLowerCase().includes(q)) &&
        (role === "ALL" || p.role === role) &&
        (source === "ALL" || (source === "EXTERNAL") === p.external),
    )
    .sort((a, b) => b.peak - a.peak || a.name.localeCompare(b.name));
}

// ---------- Booking requests ----------

export interface BookingRequest {
  id: string;
  person: string;
  role: string;
  manDays: number;
  estimatedCost: number;
  projectCode: string;
  projectName: string;
  allocation: number;
  from: string;
  to: string;
  weeks: number;
  requestedAt: string;
  // peak confirmed load of the person in the busiest week, before this request
  peakLoad: number;
  // null when the project budget is not available
  remainingBudget: number | null;
}

export interface ReleaseRequest {
  id: string;
  person: string;
  projectCode: string;
  allocation: number;
  from: string;
  to: string;
  weeks: number;
}

export type DecisionOutcome = "CONFIRMED" | "PARTIAL" | "DECLINED" | "RELEASED";

export interface BookingDecision {
  id: string;
  decidedAt: string;
  person: string;
  projectCode: string;
  from: string;
  to: string;
  allocation: number;
  outcome: DecisionOutcome;
  note: string;
}

export interface BookingQueue {
  requests: BookingRequest[];
  releases: ReleaseRequest[];
  history: BookingDecision[];
  // 8 weeks from this Monday, for the capacity outlook
  outlookWeeks: string[];
  outlook: { person: string; confirmed: number[]; requested: number[] }[];
}

export const isConflict = (r: BookingRequest) => r.peakLoad + r.allocation > 100;

export function filterRequests(requests: BookingRequest[], project: string, conflictsOnly: boolean): BookingRequest[] {
  return requests
    .filter((r) => (project === "ALL" || r.projectCode === project) && (!conflictsOnly || isConflict(r)))
    .sort((a, b) => a.from.localeCompare(b.from));
}

// Outlook colours: below 80% green, 80 to 100% amber, above 100% red.
export function outlookBand(confirmed: number): "OK" | "HIGH" | "OVER" {
  return confirmed > 100 ? "OVER" : confirmed >= 80 ? "HIGH" : "OK";
}
