import "server-only";
import type { Me, RoleAssignment } from "@/lib/me";

const assignment = (
  a: Pick<RoleAssignment, "roleCode" | "roleLabel" | "scopeType"> & Partial<RoleAssignment>,
): RoleAssignment => ({ scopeId: null, scopeName: null, isBackup: false, validFrom: null, validTo: null, ...a });

export function buildMeFixture(user: { sub: string; name?: string | null; email?: string | null }): Me {
  return {
    user: { id: user.sub, name: user.name ?? user.email ?? user.sub, email: user.email ?? null },
    roleAssignments: [
      assignment({ roleCode: "BC_OWNER", roleLabel: "Chủ hồ sơ Business Case", scopeType: "DEFAULT" }),
      assignment({
        roleCode: "PFM",
        roleLabel: "Quản lý danh mục",
        scopeType: "PORTFOLIO",
        scopeId: "portfolio-retail",
        scopeName: "Danh mục Bán lẻ",
      }),
      assignment({
        roleCode: "PM",
        roleLabel: "Quản lý dự án",
        scopeType: "PROJECT",
        scopeId: "project-crm",
        scopeName: "Dự án CRM",
        isBackup: true,
      }),
    ],
    permissions: ["ppm.access", "demand.read", "demand.create", "business-case.read", "architecture.review", "owner.approve", "finance.review", "board.decide", "finance.funding.read", "finance.funding.write", "finance.budget.read", "finance.budget.write", "projects.read", "projects.kickoff", "projects.close", "projects.report", "projects.raid", "projects.plan", "projects.booking", "resources.read", "resources.decide", "resources.import", "portfolio.read", "portfolio.decide"],
  };
}
