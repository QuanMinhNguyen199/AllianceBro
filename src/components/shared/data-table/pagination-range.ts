export type PageItem = number | { direction: "back" | "forward"; page: number };

export function getPageCount(total: number, pageSize: number): number {
  if (total <= 0 || pageSize <= 0) return 1;
  return Math.ceil(total / pageSize);
}

export function getPageRange(current: number, pageCount: number): PageItem[] {
  if (pageCount <= 7) return Array.from({ length: Math.max(1, pageCount) }, (_, i) => i + 1);

  // Keep five consecutive pages around the selection, plus the first and last page.
  const page = Math.min(Math.max(current, 1), pageCount);
  const start = Math.max(1, Math.min(page - 2, pageCount - 4));
  const end = start + 4;
  const items: PageItem[] = [];

  if (start > 1) items.push(1);
  if (start > 2) items.push({ direction: "back", page: Math.max(1, page - 5) });
  for (let i = start; i <= end; i++) items.push(i);
  if (end < pageCount - 1) items.push({ direction: "forward", page: Math.min(pageCount, page + 5) });
  if (end < pageCount) items.push(pageCount);
  return items;
}
