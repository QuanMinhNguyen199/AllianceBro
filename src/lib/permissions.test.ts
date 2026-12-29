import { describe, expect, it } from "vitest";
import { buildMeFixture } from "@/lib/bff/me.fixture";
import { getMenu } from "@/lib/nav";
import { can } from "@/lib/permissions";

const fixture = buildMeFixture({ sub: "u1" });
const withPermissions = (permissions: string[]) => ({ ...fixture, permissions });
const labels = (permissions: string[]) => getMenu(withPermissions(permissions)).map((i) => i.label);

describe("can", () => {
  it("can is false when me is undefined", () => {
    expect(can(undefined, "ppm.access")).toBe(false);
  });

  it("can checks the permissions list only", () => {
    const me = withPermissions([]);
    expect(me.roleAssignments.some((a) => a.roleCode === "PM")).toBe(true);
    expect(can(me, "demand.read")).toBe(false);
  });
});

describe("getMenu", () => {
  it("getMenu returns items whose permission the user has", () => {
    expect(labels(fixture.permissions)).toEqual(["myActions", "inbox", "architecture", "owner", "financeReview", "board", "funding", "budget", "projectOverview", "plan", "resources", "risks", "status", "bookings", "resourceDashboard", "portfolioDashboard", "changes", "analytics"]);
    expect(labels(["ppm.access"])).toEqual(["myActions"]);
    expect(labels([])).toEqual([]);
    expect(getMenu(undefined)).toEqual([]);
  });
});
