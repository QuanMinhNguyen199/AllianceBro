// shortcut: hand-written until ppm-api publishes openapi.json, then move to api-types.
// Kick-off and closure requests. Checks and final costs come from the API; the helpers below only
// validate the forms and apply this session's demo writes to the lists.

// ---------- Kick-off ----------

export interface KickoffCandidate {
  projectId: string;
  code: string;
  name: string;
  plannedStart: string | null;
  plannedEnd: string | null;
  projectManagerId: string | null;
  allocatedBudget: number;
  costCenter: string | null;
  businessCase: string;
  costLines: number;
}

export interface StartedProject {
  projectId: string;
  code: string;
  name: string;
  startedOn: string;
  projectManager: string | null;
}

export interface KickoffQueue {
  waiting: KickoffCandidate[];
  started: StartedProject[];
  managers: { id: string; name: string }[];
}

export interface KickoffForm {
  managerId: string;
  start: string;
  end: string;
  objectives: string;
  scope: string;
  deliverables: string;
}

export type KickoffError = "chooseManager" | "endAfterStart" | "fillText";

export function validateKickoff(form: KickoffForm): KickoffError | null {
  if (!form.managerId) return "chooseManager";
  if (!form.start || !form.end || form.end <= form.start) return "endAfterStart";
  if (!form.objectives.trim() || !form.scope.trim() || !form.deliverables.trim()) return "fillText";
  return null;
}

export interface KickoffRecord {
  projectId: string;
  code: string;
  name: string;
  managerName: string;
  start: string;
  end: string;
  at: string;
}

export function applyKickoffs(queue: KickoffQueue, records: KickoffRecord[]): KickoffQueue {
  if (records.length === 0) return queue;
  const done = new Set(records.map((r) => r.projectId));
  const started: StartedProject[] = records.map((r) => ({ projectId: r.projectId, code: r.code, name: r.name, startedOn: r.at, projectManager: r.managerName }));
  return {
    ...queue,
    waiting: queue.waiting.filter((w) => !done.has(w.projectId)),
    started: [...started, ...queue.started.filter((s) => !done.has(s.projectId))].slice(0, 10),
  };
}

// ---------- Closure request ----------

export type ClosureReason = "COMPLETED" | "MERGED";

export interface ClosureInfo {
  code: string;
  name: string;
  budget: number;
  openMilestones: number;
  openTasks: number;
  activeBookings: number;
  openRaid: number;
  // last published status report, and whether it is recent enough (14 days)
  lastReport: string | null;
  reportRecent: boolean;
  returnedComment: string | null;
  costs: { id: string; name: string; allocated: number; final: number }[];
  finalCost: number;
}

export function failedChecks(info: ClosureInfo): number {
  return [info.openMilestones > 0, info.openTasks > 0, info.activeBookings > 0, info.openRaid > 0, !info.reportRecent].filter(Boolean).length;
}

// A handover note is required when any check is not met.
export const closureValid = (info: ClosureInfo, handover: string) => failedChecks(info) === 0 || handover.trim().length > 0;

export interface ClosureRecord {
  code: string;
  reason: ClosureReason;
  lessons: string;
  handover: string;
  at: string;
}

// ---------- Storage readers ----------

function readList<T>(raw: string | null, keys: string[]): T[] {
  if (!raw) return [];
  try {
    const data: unknown = JSON.parse(raw);
    return Array.isArray(data) ? data.filter((d): d is T => !!d && typeof d === "object" && keys.every((k) => k in d)) : [];
  } catch {
    return [];
  }
}

export const readKickoffs = (raw: string | null) => readList<KickoffRecord>(raw, ["projectId", "code", "at"]);
export const readClosures = (raw: string | null) => readList<ClosureRecord>(raw, ["code", "reason"]);
