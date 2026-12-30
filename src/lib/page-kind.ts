export type PageKind = "list" | "overview" | "record";

const overviews = ["/projects", "/portfolio", "/portfolio/analytics", "/resources", "/finance/budget"];
const records = ["/projects/", "/business-cases/", "/finance/funding/", "/portfolio/budget-changes"];

// The rough shape of a page, so its skeleton can stand in before the page itself is here.
export function pageKind(href: string): PageKind {
  const path = href.split(/[?#]/)[0];
  if (overviews.includes(path)) return "overview";
  return records.some((prefix) => path.startsWith(prefix)) ? "record" : "list";
}
