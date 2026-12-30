// shortcut: hand-written until ppm-api publishes openapi.json, then move to api-types.
// Scores (probability × impact), levels, overdue flags and delivery health are computed by the API.

export const levels = ["CRITICAL", "HIGH", "MEDIUM", "LOW"] as const;
export type Level = (typeof levels)[number];
export type RaidType = "RISK" | "ISSUE";
export type RaidStatus = "OPEN" | "MITIGATING" | "CLOSED";
export type RiskResponse = "MITIGATE" | "AVOID" | "TRANSFER" | "ACCEPT";
export type ImpactKind = "AT_RISK" | "DELAYED" | "BLOCKED";
export type DeliveryHealth = "ON_TRACK" | ImpactKind;
export const impactAreas = ["SCHEDULE", "COST", "SCOPE", "QUALITY", "RESOURCE", "BENEFITS"] as const;
export type ImpactArea = (typeof impactAreas)[number];

export interface RaidItem {
  id: string;
  key: string;
  type: RaidType;
  title: string;
  owner: string | null;
  status: RaidStatus;
  likelihood: Level;
  severity: Level;
  // 1..16, risks only
  score: number;
  scoreLevel: Level;
  response: RiskResponse | null;
  resolutionPlan: string | null;
  dueDate: string | null;
  overdue: boolean;
  escalated: boolean;
  escalatedAt: string | null;
  affected: { task: string; kind: ImpactKind }[];
  description: string | null;
  raisedOn: string;
  impactArea: ImpactArea | null;
  cause: string;
  boardExplanation: string;
}

export interface TaskImpact {
  id: string;
  task: string;
  wbs: string;
  health: DeliveryHealth;
  origin: "DIRECT" | "DOWNSTREAM";
  sources: string[];
  impact: string;
}

export interface ProjectRisks {
  items: RaidItem[];
  // choices for the add form
  people: { id: string; name: string }[];
  openTasks: { id: string; name: string; wbs: string }[];
  impacts: TaskImpact[];
  summary: {
    responseCoverage: number;
    reviewsOverdue: number;
    issueResolutionRate: number;
    resolutionOverdue: number;
    deliveryImpact: Record<DeliveryHealth, number>;
    impactDimensions: Record<ImpactArea, number>;
  };
}

export type RaidTab = "risk" | "issue" | "impact" | "escalation";
export type StatusFilter = "ALL" | "ACTIVE" | "CLOSED";
export type LevelFilter = "ALL" | Level;

const rank: Record<Level, number> = { CRITICAL: 4, HIGH: 3, MEDIUM: 2, LOW: 1 };

export function filterRaid(items: RaidItem[], tab: RaidTab, search: string, status: StatusFilter, level: LevelFilter): RaidItem[] {
  const q = search.trim().toLowerCase();
  return items.filter((i) => {
    if (tab === "risk" && i.type !== "RISK") return false;
    if (tab === "issue" && i.type !== "ISSUE") return false;
    if (tab === "escalation" && !i.escalated) return false;
    if (status === "ACTIVE" && i.status === "CLOSED") return false;
    if (status === "CLOSED" && i.status !== "CLOSED") return false;
    // risks filter by score level, issues by severity
    if (level !== "ALL" && (i.type === "RISK" ? i.scoreLevel : i.severity) !== level) return false;
    return !q || [i.title, i.owner ?? "", i.key].some((v) => v.toLowerCase().includes(q));
  });
}

// Highest first, closed records last.
export function sortRaid(items: RaidItem[]): RaidItem[] {
  const weight = (i: RaidItem) => (i.type === "RISK" ? i.score : rank[i.severity]);
  return [...items].sort((a, b) => Number(a.status === "CLOSED") - Number(b.status === "CLOSED") || weight(b) - weight(a) || a.key.localeCompare(b.key));
}

export function filterImpacts(impacts: TaskImpact[], search: string): TaskImpact[] {
  const q = search.trim().toLowerCase();
  return impacts.filter((i) => !q || [i.task, i.wbs, ...i.sources].some((v) => v.toLowerCase().includes(q)));
}

const healthOrder: DeliveryHealth[] = ["BLOCKED", "DELAYED", "AT_RISK", "ON_TRACK"];

// Worst delivery state first, so a blocked task is never below the fold.
export function sortImpacts(impacts: TaskImpact[]): TaskImpact[] {
  return [...impacts].sort((a, b) => healthOrder.indexOf(a.health) - healthOrder.indexOf(b.health) || a.wbs.localeCompare(b.wbs, undefined, { numeric: true }));
}

// Open risks per probability (rows, high to low) × impact (columns, low to high).
export function riskMatrix(items: RaidItem[]): number[][] {
  const open = items.filter((i) => i.type === "RISK" && i.status !== "CLOSED");
  return levels.map((p) => [...levels].reverse().map((s) => open.filter((i) => i.likelihood === p && i.severity === s).length));
}

// ---------- Writes (demo until POST /projects/{code}/raid and PATCH /raid/{id}) ----------

export interface RaidInput {
  type: RaidType;
  title: string;
  ownerId: string;
  severity: Level;
  // risks only
  likelihood: Level;
  impactArea: ImpactArea | null;
  // risks only
  response: RiskResponse;
  description: string;
  plan: string;
  dueDate: string;
  taskIds: string[];
  // issues only; a risk always puts tasks at risk
  effect: ImpactKind;
}

export const validateRaid = (input: RaidInput): "titleOwner" | null => (input.title.trim() && input.ownerId ? null : "titleOwner");

export type RaidChange =
  | { kind: "ADD"; id: string; input: RaidInput; at: string }
  | { kind: "STATUS"; id: string; status: RaidStatus; at: string }
  | { kind: "EXPLAIN"; id: string; cause: string; explanation: string }
  | { kind: "PUSH"; id: string; cause: string; explanation: string; at: string };

// Which status buttons the detail dialog shows.
export function statusActions(status: RaidStatus): RaidStatus[] {
  if (status === "OPEN") return ["MITIGATING", "CLOSED"];
  if (status === "MITIGATING") return ["CLOSED"];
  return ["OPEN"];
}

export function readRaidChanges(raw: string | null): Record<string, RaidChange[]> {
  if (!raw) return {};
  try {
    const data: unknown = JSON.parse(raw);
    if (!data || typeof data !== "object" || Array.isArray(data)) return {};
    return Object.fromEntries(
      Object.entries(data as Record<string, unknown>)
        .filter(([, v]) => Array.isArray(v))
        .map(([k, v]) => [k, (v as RaidChange[]).filter((c) => !!c && typeof c === "object" && "kind" in c && "id" in c)]),
    );
  } catch {
    return {};
  }
}
