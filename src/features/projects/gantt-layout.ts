// Layout maths for the month-based Gantt: positions are percentages of the timeline width.

const DAY = 86_400_000;
const toTime = (iso: string) => Date.parse(iso.length === 10 ? `${iso}T00:00:00Z` : iso);

// First day of each month from the month of `start` to the month of `end`, as "yyyy-mm-01".
export function timelineMonths(start: string, end: string): string[] {
  const s = new Date(toTime(start));
  const e = new Date(toTime(end));
  const months: string[] = [];
  for (let d = new Date(Date.UTC(s.getUTCFullYear(), s.getUTCMonth(), 1)); d <= e; d.setUTCMonth(d.getUTCMonth() + 1)) {
    months.push(d.toISOString().slice(0, 10));
  }
  return months;
}

export interface Span {
  left: number;
  width: number;
}

// Clamped to the timeline; a minimum width keeps very short items visible.
export function barSpan(start: string, end: string, from: string, to: string, minWidth = 1.2): Span {
  const t0 = toTime(start);
  const total = Math.max(DAY, toTime(end) - t0 + DAY);
  const a = Math.max(0, Math.min(1, (toTime(from) - t0) / total));
  const b = Math.max(0, Math.min(1, (toTime(to) - t0 + DAY) / total));
  return { left: a * 100, width: Math.max(minWidth, (b - a) * 100) };
}

// null when the date falls outside the timeline.
export function markerPosition(start: string, end: string, date: string): number | null {
  const t0 = toTime(start);
  const total = toTime(end) - t0 + DAY;
  const x = (toTime(date) - t0) / total;
  return x < 0 || x > 1 ? null : x * 100;
}
