// shortcut: hand-written until ppm-api exposes POST /projects/{code}/booking-requests. The API runs the
// capacity check; this mirrors it so the demo answers the same way.

export interface Candidate {
  id: string;
  person: string;
  role: string;
  external: boolean;
  dayRate: number;
  // confirmed or pending bookings on active projects, any project
  bookings: { from: string; until: string | null; allocation: number }[];
}

export interface BookingRequestInput {
  candidateId: string;
  role: string;
  from: string;
  to: string;
  allocation: number;
  // required when the role is not in the Business Case estimate
  reason: string;
}

// The Resource Manager's decision on a request, keyed by request id.
export interface RmOutcome {
  allocation: number;
  declined: boolean;
  note: string;
}

export interface BookingRequestRecord extends BookingRequestInput {
  id: string;
  code: string;
  at: string;
}

const DAY = 86_400_000;
const addDays = (iso: string, n: number) => new Date(Date.parse(iso) + n * DAY).toISOString().slice(0, 10);

// Highest weekly booked percentage between from and to.
export function bookedPercent(candidate: Candidate, from: string, to: string): number {
  let max = 0;
  for (let week = from; week <= to; week = addDays(week, 7)) {
    const end = addDays(week, 6);
    const sum = candidate.bookings.filter((b) => b.from <= end && (b.until ?? "9999-12-31") >= week).reduce((s, b) => s + b.allocation, 0);
    max = Math.max(max, sum);
  }
  return max;
}

export type RequestError = { kind: "dates" } | { kind: "allocation" } | { kind: "reason" } | { kind: "over"; used: number; free: number };

export function validateRequest(input: BookingRequestInput, candidate: Candidate, roleInEstimate: boolean): RequestError | null {
  if (!input.from || !input.to || input.to < input.from) return { kind: "dates" };
  if (!(input.allocation > 0 && input.allocation <= 100)) return { kind: "allocation" };
  if (!roleInEstimate && !input.reason.trim()) return { kind: "reason" };
  const used = bookedPercent(candidate, input.from, input.to);
  return used + input.allocation > 100 ? { kind: "over", used, free: Math.max(0, 100 - used) } : null;
}

// Man-days the request books: allocation × working days in the window.
export const requestDays = (input: Pick<BookingRequestInput, "from" | "to" | "allocation">) =>
  Math.round((input.allocation / 100) * ((Date.parse(input.to) - Date.parse(input.from)) / DAY + 1) * (5 / 7) * 10) / 10;

export function readRequests(raw: string | null): BookingRequestRecord[] {
  if (!raw) return [];
  try {
    const data: unknown = JSON.parse(raw);
    return Array.isArray(data) ? data.filter((r): r is BookingRequestRecord => !!r && typeof r === "object" && "candidateId" in r && "code" in r) : [];
  } catch {
    return [];
  }
}
