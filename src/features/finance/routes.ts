// URLs of the funding flow. The queue page travels with the detail link so "Back to list"
// returns to the same page; only positive integers are accepted, never a free-form URL.

export function readPage(value: string | string[] | null | undefined): number {
  const raw = Array.isArray(value) ? value[0] : value;
  const page = raw && /^\d{1,4}$/.test(raw) ? Number(raw) : 1;
  return page >= 1 ? page : 1;
}

type Filters = Pick<URLSearchParams, "get">;

function fundingQuery(page: number, filters?: Filters, decided?: string) {
  const params = new URLSearchParams();
  if (page > 1) params.set("page", String(page));
  if (decided) params.set("decided", decided);
  for (const key of ["q", "status"]) {
    const value = filters?.get(key);
    if (value) params.set(key, value);
  }
  return params.toString();
}

export function fundingListUrl(page: number, decided?: string, filters?: Filters): string {
  const query = fundingQuery(page, filters, decided);
  return query ? `/finance/funding?${query}` : "/finance/funding";
}

export function readFundingProjectId(segment: string) {
  try {
    return decodeURIComponent(segment);
  } catch {
    return "";
  }
}

export function fundingReviewUrl(projectId: string, page: number, filters?: Filters): string {
  const base = `/finance/funding/${encodeURIComponent(projectId)}`;
  const query = fundingQuery(page, filters);
  return query ? `${base}?${query}` : base;
}
