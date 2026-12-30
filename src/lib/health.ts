// How a reported project status reads in the new UI: words, order and the areas behind it. Levels come from the API.
export type Health = "RED" | "AMBER" | "GREEN";
export const healthCauseKeys = ["schedule", "budget", "scope", "risk", "resource"] as const;
export type HealthCause = (typeof healthCauseKeys)[number];
export type HealthTone = "danger" | "warning" | "success" | "neutral";

// Worst first, the order every legend, filter and list uses.
export const healthLevels = ["RED", "AMBER", "GREEN", "NONE"] as const;
export type HealthLevel = (typeof healthLevels)[number];
export const healthTone: Record<HealthLevel, HealthTone> = { RED: "danger", AMBER: "warning", GREEN: "success", NONE: "neutral" };

export interface HealthRow {
  code: string;
  health: Health | null;
  lifecycle: string;
}

// The areas that are not on track in a report, worst first.
export function healthCauses(areas: Partial<Record<HealthCause, Health | null>>): HealthCause[] {
  return (["RED", "AMBER"] as const).flatMap((level) => healthCauseKeys.filter((key) => areas[key] === level));
}

const isRunning = (row: HealthRow) => row.lifecycle !== "STOPPED" && row.lifecycle !== "CLOSED";
// A stopped or closed project needs no action, whatever its last report said.
const urgency = (row: HealthRow) => (!isRunning(row) ? 3 : row.health === "RED" ? 0 : row.health === "AMBER" ? 1 : 2);

export const compareUrgency = (a: HealthRow, b: HealthRow) => urgency(a) - urgency(b) || a.code.localeCompare(b.code);

// Groups and their rows with the ones that need action on top; equal groups keep the order they came in.
export function needsActionFirst<R extends HealthRow, G extends { rows: R[] }>(groups: G[]): G[] {
  return groups
    .map((group) => ({ ...group, rows: [...group.rows].sort(compareUrgency) }))
    .sort((a, b) => Math.min(...a.rows.map(urgency)) - Math.min(...b.rows.map(urgency)));
}

// What a group has to say: how many running projects are at its worst level, or nothing when all are fine.
export function worstCount(rows: HealthRow[]): { level: "RED" | "AMBER"; count: number } | null {
  for (const level of ["RED", "AMBER"] as const) {
    const count = rows.filter((row) => isRunning(row) && row.health === level).length;
    if (count > 0) return { level, count };
  }
  return null;
}
