export type Seen = Record<string, number>;

export interface NewsEntry {
  key: string;
  // Items waiting right now; undefined while the queue is loading.
  count: number | undefined;
  // The user is looking at this list, so nothing in it is new any more.
  viewing: boolean;
}

export function isNew(seen: Seen, { key, count = 0, viewing }: NewsEntry): boolean {
  return !viewing && count > (seen[key] ?? 0);
}

// Opening a list marks it seen; finished items lower the mark so the next arrival counts as new.
export function nextSeen(seen: Seen, entries: NewsEntry[]): Seen {
  let next = seen;
  for (const { key, count, viewing } of entries) {
    if (count === undefined) continue;
    const before = seen[key] ?? 0;
    const mark = viewing ? count : Math.min(before, count);
    if (mark !== before) next = { ...next, [key]: mark };
  }
  return next;
}

export function readSeen(raw: string | null): Seen {
  try {
    const value: unknown = JSON.parse(raw ?? "{}");
    if (typeof value !== "object" || value === null || Array.isArray(value)) return {};
    return Object.fromEntries(Object.entries(value).filter((entry): entry is [string, number] => Number.isFinite(entry[1])));
  } catch {
    return {};
  }
}
