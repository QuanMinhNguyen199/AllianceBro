import { describe, expect, it } from "vitest";
import { demoPortfolioDashboard } from "@/features/portfolio/dashboard-demo";
import { demoProjectOverview } from "./demo";
import { demoStatus, reword, withCauses } from "./health-demo";

describe("sample data for the new UI", () => {
  it("has no colour names or English levels left", () => {
    const text = JSON.stringify(reword([demoProjectOverview, demoPortfolioDashboard]));
    expect(text).not.toMatch(/Đỏ|Vàng|Critical|cao nhất (High|Medium)/);
  });

  it("agrees with the project lists on the overall status", () => {
    for (const { code, health } of demoProjectOverview.projects) {
      const status = demoStatus(code, health);
      if (!status.latest) continue;
      expect(status.latest.rag.overall, code).toBe(health);
      expect(status.history.find((report) => !report.draft)?.rag.overall, code).toBe(health);
    }
  });

  it("gives every project that is off track a cause", () => {
    for (const project of withCauses(demoProjectOverview.projects)) {
      if (project.health === "RED" || project.health === "AMBER") expect(project.healthCauses, project.code).not.toHaveLength(0);
    }
  });
});
