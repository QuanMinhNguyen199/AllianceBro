import { demoProjectOverview } from "./demo";
import type { BookingRequestRecord, Candidate, RmOutcome } from "./booking-request";
import type { Booking, CoverageCell, CoveragePeriod, CoverageScale, ProjectResources, ReportingPeriod, RoleCoverage, RoleKind } from "./resource-model";

// Sample staffing data for UI review until ppm-api exposes the project resources endpoints.

const TODAY = "2026-12-24";

const ROLES: { role: string; seniority: string | null; kind: RoleKind; demand: number; capacity: number; rate: number; bc: number }[] = [
  { role: "Business Analyst", seniority: "Senior", kind: "ROLE", demand: 14, capacity: 14, rate: 650, bc: 140 },
  { role: "Developer", seniority: "Mid", kind: "ROLE", demand: 30, capacity: 22, rate: 520, bc: 260 },
  { role: "Solution Architect", seniority: "Senior", kind: "ROLE", demand: 8, capacity: 3, rate: 900, bc: 60 },
  { role: "Tester", seniority: "Mid", kind: "ROLE", demand: 10, capacity: 12, rate: 450, bc: 90 },
  { role: "Data Engineer", seniority: "Senior", kind: "OUTSIDE_BC", demand: 6, capacity: 0, rate: 700, bc: 0 },
  { role: "Unassigned work", seniority: null, kind: "UNASSIGNED", demand: 4, capacity: 0, rate: 520, bc: 0 },
];

const CANDIDATES: Candidate[] = [
  { id: "u-binh", person: "Trần Thị Bình", role: "Business Analyst", external: false, dayRate: 650, bookings: [{ from: "2026-09-01", until: "2027-03-31", allocation: 60 }] },
  { id: "u-khoa", person: "Đỗ Minh Khoa", role: "Business Analyst", external: false, dayRate: 600, bookings: [] },
  { id: "u-dung", person: "Phạm Thu Dung", role: "Developer", external: true, dayRate: 520, bookings: [{ from: "2026-08-03", until: null, allocation: 100 }] },
  { id: "u-lan", person: "Vũ Thị Lan", role: "Developer", external: false, dayRate: 500, bookings: [{ from: "2026-11-02", until: "2027-02-26", allocation: 50 }] },
  { id: "u-son", person: "Ngô Văn Sơn", role: "Developer", external: true, dayRate: 540, bookings: [] },
  { id: "u-cuong", person: "Lê Minh Cường", role: "Solution Architect", external: false, dayRate: 900, bookings: [{ from: "2026-04-06", until: "2027-03-26", allocation: 40 }, { from: "2026-10-05", until: "2027-06-30", allocation: 50 }] },
  { id: "u-mai", person: "Bùi Thanh Mai", role: "Tester", external: false, dayRate: 450, bookings: [{ from: "2027-01-04", until: "2027-04-30", allocation: 30 }] },
  { id: "u-huy", person: "Hoàng Gia Huy", role: "Data Engineer", external: true, dayRate: 700, bookings: [{ from: "2027-01-04", until: "2027-04-30", allocation: 60 }] },
];

const DAY = 86_400_000;
const iso = (t: number) => new Date(t).toISOString().slice(0, 10);
const monthEnd = (m: string) => iso(Date.UTC(Number(m.slice(0, 4)), Number(m.slice(5, 7)), 0));
const round1 = (v: number) => Math.round(v * 10) / 10;
const later = (x: string, y: string) => (x > y ? x : y);
const earlier = (x: string, y: string) => (x < y ? x : y);

// Monday to Friday between two dates, both included; 0 when the range is empty.
function weekdays(from: string, to: string): number {
  let n = 0;
  for (let t = Date.parse(from); t <= Date.parse(to); t += DAY) {
    const d = new Date(t).getUTCDay();
    if (d !== 0 && d !== 6) n++;
  }
  return n;
}

// Requests waiting for the Resource Manager; they count Monday to Friday, like PMRes.
const PENDING = [{ role: "Data Engineer", allocation: 60, from: "2027-01-04", until: "2027-04-30" }];
const pendingDays = (role: string, from: string, to: string) =>
  PENDING.filter((p) => p.role === role).reduce((s, p) => s + (p.allocation / 100) * weekdays(later(p.from, from), earlier(p.until, to)), 0);

// Weeks from the Monday on or before the first month, clipped to the reporting period.
function weeksOf(months: string[]): CoveragePeriod[] {
  if (!months.length) return [];
  const first = months[0];
  const last = monthEnd(months[months.length - 1]);
  const back = (new Date(Date.parse(first)).getUTCDay() + 6) % 7;
  const weeks: CoveragePeriod[] = [];
  for (let t = Date.parse(first) - back * DAY; iso(t) <= last; t += 7 * DAY) {
    const end = earlier(iso(t + 6 * DAY), last);
    weeks.push({ start: later(iso(t), first), end, elapsed: end < TODAY });
  }
  return weeks;
}

// A week takes each month's figures in proportion to its working days in that month.
function weekCell(role: string, cells: CoverageCell[], months: string[], week: CoveragePeriod): CoverageCell {
  let demand = 0;
  let capacity = 0;
  let estimate = 0;
  months.forEach((m, i) => {
    if (week.end < m || week.start > monthEnd(m)) return;
    const share = weekdays(later(week.start, m), earlier(week.end, monthEnd(m))) / weekdays(m, monthEnd(m));
    demand += cells[i].demand * share;
    capacity += cells[i].capacity * share;
    estimate += cells[i].estimate * share;
  });
  return { demand, capacity, shortfall: Math.max(0, demand - capacity), estimate, pending: pendingDays(role, week.start, week.end) };
}

const sumCells = (cells: CoverageCell[]): CoverageCell => ({
  demand: cells.reduce((s, c) => s + c.demand, 0),
  capacity: cells.reduce((s, c) => s + c.capacity, 0),
  shortfall: round1(cells.reduce((s, c) => s + c.shortfall, 0)),
  estimate: cells.reduce((s, c) => s + c.estimate, 0),
  pending: cells.reduce((s, c) => s + c.pending, 0),
});

export function buildDemoResources(code: string, period: ReportingPeriod, scale: CoverageScale = "MONTH"): ProjectResources {
  const project = demoProjectOverview.projects.find((p) => p.code === code);
  const start = new Date(`${project?.start ?? "2026-03-01"}T00:00:00Z`);
  const allMonths = Array.from({ length: 16 }, (_, i) => new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth() + i, 1)).toISOString().slice(0, 10));
  const months = allMonths.filter((m) => (period === "FULL" ? true : period === "UPCOMING" ? m > TODAY : m <= TODAY));
  // Demand ramps up in the build phase and down at the end.
  const shape = (m: string) => {
    const i = allMonths.indexOf(m);
    return i < 2 ? 0.4 : i < 11 ? 1 : i < 14 ? 0.7 : 0.3;
  };

  // Monthly figures first; the weekly matrix shares them out by working days.
  const monthly = ROLES.map((r) =>
    months.map((m): CoverageCell => {
      const demand = round1(r.demand * shape(m));
      const capacity = round1(r.capacity * shape(m));
      return { demand, capacity, shortfall: round1(Math.max(0, demand - capacity)), estimate: round1((r.bc / 11) * shape(m)), pending: round1(pendingDays(r.role, m, monthEnd(m))) };
    }),
  );
  const periods: CoveragePeriod[] = scale === "MONTH" ? months.map((m) => ({ start: m, end: monthEnd(m), elapsed: m <= TODAY })) : weeksOf(months);
  const roles: RoleCoverage[] = ROLES.map((r, k) => {
    const cells = scale === "MONTH" ? monthly[k] : periods.map((p) => weekCell(r.role, monthly[k], months, p));
    return { id: `role-${k}`, role: r.role, seniority: r.seniority, kind: r.kind, cells, totalShortfall: round1(cells.reduce((s, c) => s + c.shortfall, 0)) };
  });
  const rolesTotal = periods.map((_, i) => sumCells(roles.map((r) => r.cells[i])));
  const monthTotals = months.map((_, i) => sumCells(monthly.map((cells) => cells[i])));
  const demand = Math.round(monthTotals.reduce((s, c) => s + c.demand, 0));
  const capacity = Math.round(monthTotals.reduce((s, c) => s + c.capacity, 0));
  const shortfall = Math.round(monthTotals.reduce((s, c) => s + c.shortfall, 0));
  const largest = rolesTotal.reduce<{ start: string; end: string; shortfall: number } | null>(
    (best, c, i) => (c.shortfall > (best?.shortfall ?? 0) ? { start: periods[i].start, end: periods[i].end, shortfall: c.shortfall } : best),
    null,
  );
  const effort = ROLES.map((r, k) => {
    const current = Math.round(r.demand * 11);
    return {
      id: `e-${k}`,
      role: r.role,
      seniority: r.seniority,
      businessCaseEffort: r.bc,
      currentEffort: current,
      effortVariance: current - r.bc,
      dayRate: r.rate,
      businessCaseCost: r.bc * r.rate,
      currentCost: current * r.rate,
      costVariance: (current - r.bc) * r.rate,
    };
  });
  const sum = (key: "businessCaseEffort" | "currentEffort" | "effortVariance" | "businessCaseCost" | "currentCost" | "costVariance") =>
    effort.reduce((s, e) => s + e[key], 0);

  return {
    period,
    scale,
    deliveryMethod: project?.deliveryModel ?? "",
    planSource: project?.phase === "AWAITING_KICKOFF" ? "BUSINESS_CASE" : "PLAN",
    businessCaseEffort: ROLES.reduce((s, r) => s + r.bc, 0),
    projectEnd: project?.end ?? "2027-06-30",
    months,
    profile: months.map((m, i) => ({ demand: monthTotals[i].demand, capacity: monthTotals[i].capacity, estimate: Math.round(ROLES.reduce((s, r) => s + (r.bc / 11) * shape(m), 0)) })),
    periods,
    kpis: {
      coverage: demand > 0 ? (demand - shortfall) / demand : null,
      demand,
      estimate: Math.round(months.reduce((s, m) => s + ROLES.reduce((a, r) => a + (r.bc / 11) * shape(m), 0), 0)),
      capacity,
      shortfall,
    },
    roles,
    rolesTotal,
    largestShortfall: largest,
    attention: roles
      .filter((r) => r.totalShortfall > 0.05)
      .sort((a, b) => b.totalShortfall - a.totalShortfall)
      .slice(0, 4)
      .map((r) => ({ role: r.seniority ? `${r.role} - ${r.seniority}` : r.role, uncovered: r.totalShortfall, outsideBc: r.kind === "OUTSIDE_BC" })),
    reconciliation: { outsideBc: [{ role: "Data Engineer - Senior", days: 66 }], pendingRequests: 2, showElapsed: period !== "UPCOMING" },
    effort,
    effortTotal: {
      businessCaseEffort: sum("businessCaseEffort"),
      currentEffort: sum("currentEffort"),
      effortVariance: sum("effortVariance"),
      businessCaseCost: sum("businessCaseCost"),
      currentCost: sum("currentCost"),
      costVariance: sum("costVariance"),
    },
    team: [
      { id: "t1", person: "Lê Minh Cường", role: "Solution Architect", external: false, dayRate: 900, tasks: 3, openTasks: 2, assignedDays: 60, load: 1.15, bookedHere: 40 },
      { id: "t2", person: "Nguyễn Văn An", role: "Project Manager", external: false, dayRate: 750, tasks: 4, openTasks: 1, assignedDays: 45, load: 0.6, bookedHere: 50 },
      { id: "t3", person: "Phạm Thu Dung", role: "Developer", external: true, dayRate: 520, tasks: 2, openTasks: 2, assignedDays: 80, load: 0.9, bookedHere: 100 },
      { id: "t4", person: "Trần Thị Bình", role: "Business Analyst", external: false, dayRate: 650, tasks: 3, openTasks: 2, assignedDays: 55, load: 0.75, bookedHere: null },
    ],
    bookings: [
      { id: "b1", person: "Lê Minh Cường", role: "Solution Architect", external: false, allocation: 40, adjustedByRm: true, from: "2026-04-06", until: "2027-03-26", endsBeforeProject: true, status: "CONFIRMED" },
      { id: "b2", person: "Nguyễn Văn An", role: "Project Manager", external: false, allocation: 50, adjustedByRm: false, from: "2026-03-02", until: project?.end ?? null, endsBeforeProject: false, status: "CONFIRMED" },
      { id: "b3", person: "Phạm Thu Dung", role: "Developer", external: true, allocation: 100, adjustedByRm: false, from: "2026-08-03", until: null, endsBeforeProject: false, status: "CONFIRMED" },
      { id: "b4", person: "Hoàng Gia Huy", role: "Data Engineer", external: true, allocation: 60, adjustedByRm: false, from: "2027-01-04", until: "2027-04-30", endsBeforeProject: true, status: "PENDING" },
    ],
    bookingsEndingEarly: 2,
    candidates: CANDIDATES,
    estimateRoles: ROLES.filter((r) => r.kind === "ROLE").map((r) => r.role),
  };
}

// Adds this session's booking requests as bookings, the way the API would: pending until the Resource
// Manager decides, then confirmed (possibly at another percentage) or declined.
export function applyBookingRequests(base: ProjectResources, requests: BookingRequestRecord[], outcomes: Record<string, RmOutcome> = {}): ProjectResources {
  if (!requests.length) return base;
  const mine = [...requests].reverse();
  const live = mine.filter((r) => !outcomes[r.id]?.declined);
  return {
    ...base,
    bookings: [
      ...base.bookings,
      ...mine.map((r) => {
        const c = base.candidates.find((x) => x.id === r.candidateId);
        const o = outcomes[r.id];
        const status = !o ? "PENDING" : o.declined ? "DECLINED" : "CONFIRMED";
        const allocation = o && !o.declined ? o.allocation : r.allocation;
        return { id: r.id, person: c?.person ?? r.candidateId, role: r.role, external: c?.external ?? false, allocation, adjustedByRm: allocation !== r.allocation, from: r.from, until: r.to, endsBeforeProject: r.to < base.projectEnd, status: status as Booking["status"], note: o?.note || undefined };
      }),
    ],
    candidates: base.candidates.map((c) => ({ ...c, bookings: [...c.bookings, ...live.filter((r) => r.candidateId === c.id).map((r) => ({ from: r.from, until: r.to, allocation: outcomes[r.id]?.allocation ?? r.allocation }))] })),
    reconciliation: { ...base.reconciliation, pendingRequests: base.reconciliation.pendingRequests + mine.filter((r) => !outcomes[r.id]).length },
  };
}
