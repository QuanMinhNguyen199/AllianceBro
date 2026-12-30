import { getPageCount } from "@/components/shared/data-table/pagination-range";

export const pageSize = 6;
export const statusOptions = ["All", "Draft", "InReview", "Returned", "Validated"] as const;
export type Filter = (typeof statusOptions)[number];
export type Status = Exclude<Filter, "All"> | "Rejected" | "Selected";

export interface Demand {
  code: string;
  name: string;
  owner: string;
  portfolio: string;
  currency: string;
  created: number;
  versions: { revision: number; status: Status }[];
}

export type InboxRow = Omit<Demand, "versions"> & Demand["versions"][number];

export function latestRows(demands: Demand[]): InboxRow[] {
  return demands.map(({ versions, ...fields }) => {
    const latest = versions.reduce((a, b) => a.revision > b.revision ? a : b, { revision: 0, status: "Draft" });
    return { ...fields, ...latest };
  }).sort((a, b) => b.created - a.created);
}

export function inboxAction(status: Status, canCreate: boolean) {
  if (status === "Draft" && canCreate) return "edit";
  return status === "InReview" ? "track" : "view";
}

export function statusFilter(value: string | null): Filter {
  return statusOptions.find((status) => status === value) ?? "All";
}

export function initials(owner: string) {
  const parts = owner.trim().split(/\s+/);
  return (parts[0].charAt(0) + (parts.length > 1 ? parts.at(-1)!.charAt(0) : "")).toUpperCase() || "—";
}

function normalize(text: string) {
  return text.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "").replaceAll("đ", "d");
}

export function inboxPage(rows: InboxRow[], query: string, status: Filter, requested: number, size = pageSize) {
  const needle = normalize(query.trim());
  const matches = rows.filter((row) =>
    (status === "All" || row.status === status) &&
    (!needle || [row.name, row.code, row.owner].some((field) => normalize(field).includes(needle))),
  );
  const total = matches.length;
  const page = Number.isSafeInteger(requested)
    ? Math.max(1, Math.min(requested, getPageCount(total, size)))
    : 1;
  const offset = (page - 1) * size;
  return { page, total, rows: matches.slice(offset, offset + size) };
}

export function inboxStats(rows: InboxRow[], now: number) {
  const since = new Date(now);
  since.setDate(since.getDate() - 7);
  since.setHours(0, 0, 0, 0);
  return {
    All: rows.length,
    Draft: rows.filter((row) => row.status === "Draft").length,
    Returned: rows.filter((row) => row.status === "Returned").length,
    InReview: rows.filter((row) => row.status === "InReview").length,
    Validated: rows.filter((row) => row.status === "Validated").length,
    recent: rows.filter((row) => row.created >= since.getTime()).length,
  };
}
