import { describe, expect, it } from "vitest";
import { buildMeFixture } from "@/lib/bff/me.fixture";
import { getActiveItem, getMenu, getMenuGroups, NAV_GROUPS, NAV_ITEMS } from "@/lib/nav";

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
  it("shows only groups and entries the account can open", () => {
    const me = buildMeFixture({ sub: "test" });
    expect(new Set(NAV_ITEMS.map(({ href }) => href)).size).toBe(NAV_ITEMS.length);
    expect(getMenuGroups(me)).toEqual(NAV_GROUPS);
    expect(getMenuGroups({ ...me, permissions: [] })).toEqual([]);
    expect(getMenuGroups({ ...me, permissions: ["demand.read", "board.decide"] }).map(({ items }) => items.map(({ label }) => label)))
      .toEqual([["inbox"], ["board"]]);
  });

  it("does not list pages that are not built", () => {
    for (const href of ["/demands/reviews", "/demands/cases", "/admin/navigation", "/admin/import", "/admin/roles"]) {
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
