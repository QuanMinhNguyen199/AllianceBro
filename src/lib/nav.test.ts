import { describe, expect, it } from "vitest";
import { buildMeFixture } from "@/lib/bff/me.fixture";
import { getActiveItem, getMenu, NAV_GROUPS, NAV_ITEMS } from "@/lib/nav";

describe("getActiveItem", () => {
  const root = { ...NAV_ITEMS[0], href: "/" };
  const projects = { ...root, href: "/projects" };
  const plan = { ...root, href: "/projects/plan" };
  const items = [root, projects, plan];

  it("matches home only at the root", () => {
    expect(getActiveItem(items, "/")).toBe(root);
    expect(getActiveItem(items, "/projectsfake")).toBeUndefined();
  });

  it("selects the closest visible ancestor for nested pages", () => {
    expect(getActiveItem(items, "/projects/plan/1")).toBe(plan);
    expect(getActiveItem([projects], "/projects/plan/1")).toBe(projects);
    expect(getActiveItem([], "/projects")).toBeUndefined();
  });
});

describe("sidebar catalogue", () => {
  it("keeps every group visible even when the account has no permissions", () => {
    expect(NAV_GROUPS).toHaveLength(8);
    expect(NAV_GROUPS.every((group) => group.items.length > 0)).toBe(true);
    expect(new Set(NAV_ITEMS.map(({ href }) => href)).size).toBe(NAV_ITEMS.length);
    expect(NAV_ITEMS.map(({ href }) => href)).toContain("/demands");
    expect(getMenu({ ...buildMeFixture({ sub: "test" }), permissions: [] })).toEqual([]);
  });

  it("shows Demand Inbox directly and excludes the three hidden Power Apps entries", () => {
    expect(NAV_GROUPS.find((group) => group.label === "demand")?.items).toEqual([
      { label: "inbox", href: "/demands", permission: "demand.read" },
    ]);
    for (const href of ["/demands/reviews", "/demands/cases", "/admin/navigation"]) {
      expect(NAV_ITEMS.map((item) => item.href)).not.toContain(href);
    }
  });

  it("never links a planned route or marks it as the active page", () => {
    const menu = getMenu(buildMeFixture({ sub: "test" }));
    expect(menu.map(({ href }) => href)).toEqual(["/", "/demands", "/approvals/architecture", "/approvals/owner", "/approvals/finance", "/approvals/board", "/finance/funding", "/finance/budget", "/projects", "/projects/plan", "/projects/resources", "/projects/risks", "/projects/status", "/resources/bookings", "/resources", "/portfolio", "/portfolio/budget-changes", "/portfolio/analytics"]);
    expect(getActiveItem(menu, "/demands/DM-001")?.label).toBe("inbox");
    expect(getActiveItem(menu, "/approvals/owner")?.label).toBe("owner");
    expect(getActiveItem(menu, "/approvals/architecture")?.label).toBe("architecture");
  });
});
