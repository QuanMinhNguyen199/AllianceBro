// shortcut: hand-written until ppm-api exposes POST /resources/bookings/{id}/decision. The API owns the
// rules; these mirror RMBook so the demo answers the same way.

import type { BookingDecision, BookingQueue, BookingRequest, ResourceDashboard } from "./model";

export type DecisionKind = "CONFIRM" | "PARTIAL" | "DECLINE";

export interface DecisionRecord {
  requestId: string;
  kind: DecisionKind;
  // the percentage booked; the asked one unless the Resource Manager adjusted it
  allocation: number;
  // decline reason, required for DECLINE
  reason: string;
  at: string;
}

const weekEnd = (monday: string) => new Date(Date.parse(monday) + 6 * 86_400_000).toISOString().slice(0, 10);

// What is left after the person's busiest confirmed week.
export const freeCapacity = (r: BookingRequest) => Math.max(0, 100 - r.peakLoad);

export type DecisionError = "allocation" | "reason" | "noFree";

export function validateDecision(request: BookingRequest, kind: DecisionKind, allocation: number, reason: string): DecisionError | null {
  if (kind === "DECLINE") return reason.trim() ? null : "reason";
  if (kind === "PARTIAL") return freeCapacity(request) > 0 ? null : "noFree";
  return Number.isInteger(allocation) && allocation > 0 && allocation <= 100 ? null : "allocation";
}

// Cost scales with the booked percentage, as RMBook does.
export const bookedCost = (r: BookingRequest, allocation: number) => Math.round((r.estimatedCost * allocation) / Math.max(1, r.allocation));

export function decisionNote(r: BookingRequest, d: DecisionRecord): string {
  if (d.kind === "DECLINE") return d.reason.trim();
  if (d.kind === "PARTIAL") return `Đáp ứng một phần: ${d.allocation}% trên ${r.allocation}% yêu cầu (phần năng lực còn trống).`;
  return d.allocation !== r.allocation ? `Resource Manager điều chỉnh: ${r.allocation}% → ${d.allocation}%` : "";
}

// Moves decided requests (stored newest first) into the history and the outlook.
export function applyDecisions(queue: BookingQueue, decisions: DecisionRecord[]): BookingQueue {
  if (!decisions.length) return queue;
  const byId = new Map(decisions.map((d) => [d.requestId, d]));
  const decided = queue.requests.filter((r) => byId.has(r.id));
  const history: BookingDecision[] = decided.map((r) => {
    const d = byId.get(r.id)!;
    return {
      id: `d-${r.id}`,
      decidedAt: d.at,
      person: r.person,
      projectCode: r.projectCode,
      from: r.from,
      to: r.to,
      allocation: d.kind === "DECLINE" ? r.allocation : d.allocation,
      outcome: d.kind === "DECLINE" ? "DECLINED" : d.kind === "PARTIAL" || d.allocation < r.allocation ? "PARTIAL" : "CONFIRMED",
      note: decisionNote(r, d),
    };
  });
  const outlook = queue.outlook.map((row) => {
    const mine = decided.filter((r) => r.person === row.person);
    if (!mine.length) return row;
    const confirmed = [...row.confirmed];
    const requested = [...row.requested];
    for (const r of mine) {
      const d = byId.get(r.id)!;
      queue.outlookWeeks.forEach((week, i) => {
        if (week > r.to || weekEnd(week) < r.from) return;
        requested[i] = Math.max(0, requested[i] - r.allocation);
        if (d.kind !== "DECLINE") confirmed[i] += d.allocation;
      });
    }
    return { ...row, confirmed, requested };
  });
  return { ...queue, requests: queue.requests.filter((r) => !byId.has(r.id)), history: [...history, ...queue.history], outlook };
}

export function readDecisions(raw: string | null): DecisionRecord[] {
  if (!raw) return [];
  try {
    const data: unknown = JSON.parse(raw);
    return Array.isArray(data) ? data.filter((d): d is DecisionRecord => !!d && typeof d === "object" && "requestId" in d && "kind" in d) : [];
  } catch {
    return [];
  }
}

// ---------- Releases (demo until POST /resources/bookings/release) ----------

// A release ends a person's bookings on a stopped or closed project from today.
export interface ReleaseRecord {
  person: string;
  projectCode: string;
  at: string;
}

const released = (releases: ReleaseRecord[], person: string, projectCode: string) => releases.find((r) => r.person === person && r.projectCode === projectCode);

export function applyReleases(queue: BookingQueue, releases: ReleaseRecord[]): BookingQueue {
  if (!releases.length) return queue;
  const done = queue.releases.filter((r) => released(releases, r.person, r.projectCode));
  const history: BookingDecision[] = done.map((r) => ({
    id: `rel-${r.id}`,
    decidedAt: released(releases, r.person, r.projectCode)!.at,
    person: r.person,
    projectCode: r.projectCode,
    from: r.from,
    to: r.to,
    allocation: r.allocation,
    outcome: "RELEASED",
    note: "Giải phóng vì dự án đã dừng hoặc đóng.",
  }));
  return { ...queue, releases: queue.releases.filter((r) => !done.includes(r)), history: [...history, ...queue.history] };
}

export function applyDashboardReleases(data: ResourceDashboard, releases: ReleaseRecord[]): ResourceDashboard {
  if (!releases.length) return data;
  const personName = (id: string) => data.people.find((p) => p.id === id)?.name ?? "";
  const bookings = data.bookings.filter((b) => !(b.stoppedLifecycle && released(releases, personName(b.personId), b.projectCode)));
  const stopped = bookings.filter((b) => b.stoppedLifecycle);
  const codes = [...new Set(stopped.map((b) => b.projectCode))];
  return {
    ...data,
    bookings,
    stoppedProjects: { codes, people: new Set(stopped.map((b) => b.personId)).size },
    attention: codes.length ? data.attention : data.attention.filter((a) => a.kind !== "RELEASE_REVIEW"),
    exceptions: data.exceptions.filter((e) => e.kind !== "RELEASE_REVIEW" || codes.some((c) => e.subject.includes(c))),
  };
}

export function readReleases(raw: string | null): ReleaseRecord[] {
  if (!raw) return [];
  try {
    const data: unknown = JSON.parse(raw);
    return Array.isArray(data) ? data.filter((r): r is ReleaseRecord => !!r && typeof r === "object" && "person" in r && "projectCode" in r) : [];
  } catch {
    return [];
  }
}
