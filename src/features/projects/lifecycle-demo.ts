import { demoProjectOverview } from "./demo";
import type { ClosureInfo, KickoffQueue } from "./lifecycle-model";

// Sample kick-off and closure data for UI review until ppm-api exposes the project lifecycle endpoints.

export const demoKickoffQueue: KickoffQueue = {
  waiting: [
    { projectId: "p-105", code: "PRJ-105", name: "Ứng dụng đại lý mới", plannedStart: "2027-01-11", plannedEnd: "2027-09-30", projectManagerId: "pm-1", allocatedBudget: 140000, costCenter: "CC-4050", businessCase: "BC Ứng dụng đại lý", costLines: 4 },
    { projectId: "p-111", code: "PRJ-111", name: "Số hoá hồ sơ bảo hiểm", plannedStart: null, plannedEnd: null, projectManagerId: null, allocatedBudget: 95000, costCenter: null, businessCase: "BC Số hoá hồ sơ", costLines: 2 },
  ],
  started: [
    { projectId: "p-102", code: "PRJ-102", name: "Cổng khách hàng doanh nghiệp", startedOn: "2026-12-01", projectManager: "Nguyễn Văn An" },
  ],
  managers: [
    { id: "pm-1", name: "Nguyễn Văn An" },
    { id: "pm-2", name: "Trần Thị Bình" },
    { id: "pm-3", name: "Lê Minh Cường" },
  ],
};

export function buildDemoClosure(code: string): ClosureInfo | null {
  const p = demoProjectOverview.projects.find((x) => x.code === code);
  if (!p) return null;
  const ready = p.phase === "CLOSING";
  const costs = [
    { id: "c1", name: "Phát triển phần mềm", allocated: Math.round(p.approvedBudget * 0.6), final: Math.round(p.actualSpend * 0.62) },
    { id: "c2", name: "Bản quyền", allocated: Math.round(p.approvedBudget * 0.25), final: Math.round(p.actualSpend * 0.25) },
    { id: "c3", name: "Đào tạo", allocated: Math.round(p.approvedBudget * 0.15), final: Math.round(p.actualSpend * 0.13) },
  ];
  return {
    code: p.code,
    name: p.name,
    budget: p.approvedBudget,
    openMilestones: ready ? 0 : 2,
    openTasks: ready ? 0 : 5,
    activeBookings: ready ? 0 : 1,
    openRaid: p.openRisks,
    lastReport: "2026-12-19",
    reportRecent: ready,
    returnedComment: code === "PRJ-104" ? "Còn hạng mục bàn giao cho vận hành chưa rõ người nhận." : null,
    costs,
    finalCost: costs.reduce((s, c) => s + c.final, 0),
  };
}
