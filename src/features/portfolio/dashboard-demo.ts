import { confirmedProject, type ProposalRecord } from "./what-if";
import type { Phase, PortfolioDashboard, PortfolioProject } from "./dashboard-model";

// Sample portfolio data for UI review until ppm-api exposes the portfolio dashboard endpoint.

const p = (row: Partial<PortfolioProject> & Pick<PortfolioProject, "code" | "name" | "portfolio">): PortfolioProject => ({
  deliveryModel: "Agile",
  lifecycle: "IN_DELIVERY",
  phase: "EXECUTING",
  health: "GREEN",
  start: "2026-03-01",
  end: "2027-06-30",
  budget: 250000,
  spent: 90000,
  elapsed: 0.4,
  forecast: 250000,
  benefitsPerYear: 120000,
  bookedFte: 1,
  nextMilestone: { name: "UAT hoàn tất", date: "2027-01-15", status: "PLANNED" },
  allMilestonesAchieved: false,
  lateMilestones: 0,
  openRisks: 1,
  highRisks: 0,
  value: 2.4,
  risk: { cost: 0, schedule: 0, raid: 0, health: 0 },
  reasons: [],
  ...row,
});

const projects: PortfolioProject[] = [
  p({ code: "PRJ-101", bookedFte: 1.9, name: "Nâng cấp CRM bán lẻ", portfolio: "Bán lẻ", health: "AMBER", budget: 420000, spent: 260000, elapsed: 0.45, forecast: 455000, benefitsPerYear: 210000, value: 2.31, openRisks: 4, highRisks: 1, nextMilestone: { name: "Go-live giai đoạn 1", date: "2027-01-08", status: "AT_RISK" }, risk: { cost: 1, schedule: 1, raid: 1, health: 1 }, reasons: ["Dự báo vượt ngân sách (đến 10%)", "Tiến độ chậm 12 điểm so với thời gian đã qua", "1 rủi ro hoặc vấn đề cao đang mở", "Báo cáo gần nhất là Vàng"] }),
  p({ code: "PRJ-102", bookedFte: 0.3, name: "Cổng khách hàng doanh nghiệp", portfolio: "Doanh nghiệp", deliveryModel: "Waterfall", phase: "INITIATING", budget: 185000, spent: 12000, elapsed: 0.05, forecast: 185000, benefitsPerYear: 60000, value: 1.62 }),
  p({ code: "PRJ-103", bookedFte: 0.7, name: "Data platform giai đoạn 2", portfolio: "Dữ liệu", health: "RED", budget: 910000, spent: 610000, elapsed: 0.5, forecast: 1010000, benefitsPerYear: 150000, value: 0.74, lateMilestones: 2, openRisks: 6, highRisks: 3, nextMilestone: { name: "Hoàn tất ETL", date: "2026-12-10", status: "MISSED" }, risk: { cost: 2, schedule: 2, raid: 2, health: 2 }, reasons: ["Dự báo vượt ngân sách hơn 10%", "Mốc quá hạn: Hoàn tất ETL", "3 rủi ro hoặc vấn đề cao đang mở", "Báo cáo gần nhất là Đỏ"] }),
  p({ code: "PRJ-104", bookedFte: 0.8, name: "Tự động hoá bồi thường", portfolio: "Bồi thường", deliveryModel: "Operational", budget: 75000, spent: 20000, elapsed: 0.6, forecast: 72000, benefitsPerYear: 90000, value: 6.25, risk: { cost: 0, schedule: 2, raid: 0, health: 0 }, reasons: ["Tiến độ chậm 25 điểm so với thời gian đã qua"] }),
  p({ code: "PRJ-106", name: "Chuẩn hoá tài khoản kế toán", portfolio: "Tài chính", deliveryModel: "Waterfall", phase: "CLOSING", budget: 98000, spent: 95000, elapsed: 1, forecast: 97000, benefitsPerYear: 40000, value: 2.06, nextMilestone: null, allMilestonesAchieved: true, openRisks: 0 }),
  p({ code: "PRJ-107", name: "Thử nghiệm chatbot", portfolio: "Đổi mới", lifecycle: "DEFERRED", phase: "DEFERRED", health: "AMBER", budget: 60000, spent: 18000, elapsed: 0.35, forecast: 60000, benefitsPerYear: 8000, value: 0.67, risk: { cost: 0, schedule: 1, raid: 1, health: 1 }, reasons: ["Báo cáo gần nhất là Vàng"] }),
  p({ code: "PRJ-108", bookedFte: 0.1, name: "Ứng dụng đại lý cũ", portfolio: "Bán lẻ", deliveryModel: "Waterfall", lifecycle: "STOPPED", phase: "STOPPED", health: "RED", budget: 300000, spent: 188000, elapsed: 0.7, forecast: 188000, benefitsPerYear: 0, value: 0, openRisks: 0 }),
  p({ code: "PRJ-109", bookedFte: 0, name: "Nâng cấp hạ tầng mạng", portfolio: "Hạ tầng", deliveryModel: "Operational", lifecycle: "CLOSED", phase: "CLOSED", budget: 120000, spent: 117000, elapsed: 1, forecast: 117000, benefitsPerYear: 30000, value: 1.28, nextMilestone: null, allMilestonesAchieved: true, openRisks: 0 }),
  p({ code: "PRJ-110", name: "Báo cáo quản trị rủi ro", portfolio: "Dữ liệu", deliveryModel: "Waterfall", budget: 160000, spent: 70000, elapsed: 0.42, forecast: 165000, benefitsPerYear: 70000, value: 2.12, openRisks: 3, highRisks: 1, nextMilestone: { name: "Thiết kế dashboard", date: "2027-01-20", status: "PLANNED" }, risk: { cost: 1, schedule: 0, raid: 1, health: 0 }, reasons: ["Dự báo vượt ngân sách (đến 10%)", "1 rủi ro hoặc vấn đề cao đang mở"] }),
];

const phases: Phase[] = ["PLANNING", "INITIATING", "EXECUTING", "CLOSING", "DEFERRED", "STOPPED", "CLOSED"];
const sum = (list: PortfolioProject[], key: "budget" | "spent" | "forecast" | "benefitsPerYear") => list.reduce((s, x) => s + x[key], 0);

// What the API derives from the project list: delivery, finance and benefit totals, lifecycle counts and
// portfolio rollups. Stopped and closed projects do not count as running.
function derive(list: PortfolioProject[]) {
  const running = list.filter((x) => x.lifecycle !== "STOPPED" && x.lifecycle !== "CLOSED");
  const portfolios = [...new Set(running.map((x) => x.portfolio))].sort((a, b) => a.localeCompare(b));
  return {
    delivery: {
      total: running.length,
      green: running.filter((x) => x.health === "GREEN").length,
      amber: running.filter((x) => x.health === "AMBER").length,
      red: running.filter((x) => x.health === "RED").length,
      notReported: running.filter((x) => !x.health).length,
    },
    finance: { budget: sum(running, "budget"), forecast: sum(running, "forecast"), spent: sum(running, "spent") },
    benefits: { perYear: sum(running, "benefitsPerYear"), paybackYears: sum(running, "forecast") / sum(running, "benefitsPerYear") },
    portfolioAverageValue: (5 * sum(running, "benefitsPerYear")) / sum(running, "forecast"),
    lifecycleCounts: Object.fromEntries(phases.map((ph) => [ph, list.filter((x) => x.phase === ph).length])) as Record<Phase, number>,
    rollups: portfolios.map((pf) => {
      const list = running.filter((x) => x.portfolio === pf);
      const budget = sum(list, "budget");
      return {
        portfolio: pf,
        projects: list.length,
        budget,
        spent: sum(list, "spent"),
        plannedToDate: list.reduce((s, x) => s + x.budget * x.elapsed, 0),
        forecastVariance: sum(list, "forecast") - budget,
        benefitsPerYear: sum(list, "benefitsPerYear"),
        forecast: sum(list, "forecast"),
        openRisks: list.reduce((s, x) => s + x.openRisks, 0),
        highRisks: list.reduce((s, x) => s + x.highRisks, 0),
        lateProjects: list.filter((x) => x.lateMilestones > 0).map((x) => x.code),
        indicators: {
          risk: Math.max(...list.map((x) => x.risk.raid + (x.highRisks > 1 ? 1 : 0))),
          issue: Math.max(...list.map((x) => (x.highRisks > 0 ? 2 : 0))),
          resource: pf === "Bồi thường" ? 3 : 0,
          budget: Math.max(...list.map((x) => (x.forecast > x.budget * 1.05 ? 3 : x.forecast > x.budget ? 2 : 0))),
          workDone: Math.max(...list.map((x) => (x.lateMilestones > 0 ? 3 : x.nextMilestone?.status === "AT_RISK" ? 2 : 0))),
        },
      };
    }),
  };
}

const totals = derive(projects);

// Same submitted case as the Governance tab, including the What-if fields the Board needs.
export const demoDeferral: ProposalRecord = {
  id: "g3", code: "PRJ-107", kind: "DEFER", target: null, note: "Tạm hoãn 6 tháng",
  impact: { scheduleDays: 180, costEur: 0, fteFreed: 1 },
  by: "Nguyễn Thị Tú Anh", at: "2026-12-15T08:00:00Z",
};

const governance: PortfolioDashboard["governance"] = [
  { id: "g1", submittedAt: "2026-12-20", projectCode: "PRJ-103", projectName: "Data platform giai đoạn 2", type: "BUDGET_CHANGE", status: "SUBMITTED", comment: "Xin thêm 45.000 EUR" },
  { id: "g2", submittedAt: "2026-12-18", projectCode: "PRJ-106", projectName: "Chuẩn hoá tài khoản kế toán", type: "CLOSURE", status: "SUBMITTED", comment: "Hoàn thành" },
  { id: demoDeferral.id, submittedAt: demoDeferral.at.slice(0, 10), projectCode: demoDeferral.code, projectName: "Thử nghiệm chatbot", type: demoDeferral.kind, status: "SUBMITTED", comment: demoDeferral.note },
  { id: "g4", submittedAt: "2026-12-05", projectCode: "PRJ-101", projectName: "Nâng cấp CRM bán lẻ", type: "BUDGET_CHANGE", status: "DECIDED", comment: "Duyệt +20.000 EUR" },
  { id: "g5", submittedAt: "2026-11-20", projectCode: "PRJ-110", projectName: "Báo cáo quản trị rủi ro", type: "BUDGET_CHANGE", status: "WITHDRAWN", comment: "Chưa đủ căn cứ" },
];
const waiting = governance.filter((item) => item.status === "SUBMITTED");

export const demoPortfolioDashboard: PortfolioDashboard = {
  summary: {
    delivery: totals.delivery,
    finance: totals.finance,
    benefits: totals.benefits,
    governance: {
      waiting: waiting.length,
      budgetChange: waiting.filter((item) => item.type === "BUDGET_CHANGE").length,
      closure: waiting.filter((item) => item.type === "CLOSURE").length,
      board: waiting.filter((item) => item.type === "STOP" || item.type === "DEFER" || item.type === "SWITCH").length,
    },
  },
  portfolioAverageValue: totals.portfolioAverageValue,
  lifecycleCounts: totals.lifecycleCounts,
  projects,
  rollups: totals.rollups,
  attention: [
    { id: "a0", severity: 1, order: 0, projectCode: "PRJ-103", kind: "PUSHED_BY_PM", message: "Nhà cung cấp cloud chậm bàn giao - cần quyết định thuê môi trường tạm", when: "2026-12-18" },
    { id: "a1", severity: 1, order: 1, projectCode: "PRJ-103", kind: "MILESTONE_MISSED", message: "Hoàn tất ETL", when: "2026-12-10" },
    { id: "a2", severity: 1, order: 3, projectCode: "PRJ-101", kind: "RAID_HIGH", message: "Thiếu kiến trúc sư tích hợp", when: null },
    { id: "a3", severity: 1, order: 4, projectCode: "PRJ-103", kind: "STATUS_RED", message: "Báo cáo tình trạng gần nhất của Data platform giai đoạn 2 là Đỏ", when: "2026-12-19" },
    { id: "a4", severity: 2, order: 5, projectCode: "PRJ-101", kind: "SPEND_AHEAD", message: "Đã chi 62% ngân sách, mới qua 45% thời gian", when: null },
    { id: "a5", severity: 2, order: 6, projectCode: "PRJ-104", kind: "SPEND_BEHIND", message: "Đã chi 27% ngân sách, đã qua 60% thời gian", when: null },
    { id: "a6", severity: 2, order: 7, projectCode: "PRJ-101", kind: "MILESTONE_AT_RISK", message: "Go-live giai đoạn 1", when: "2027-01-08" },
  ],
  boardWaiting: ["Defer PRJ-107"],
  milestones: [
    { id: "m1", date: "2027-01-08", projectCode: "PRJ-101", name: "Go-live giai đoạn 1", status: "AT_RISK" },
    { id: "m2", date: "2027-01-15", projectCode: "PRJ-104", name: "UAT hoàn tất", status: "PLANNED" },
    { id: "m3", date: "2027-01-20", projectCode: "PRJ-110", name: "Thiết kế dashboard", status: "PLANNED" },
    { id: "m4", date: "2027-02-28", projectCode: "PRJ-102", name: "Chốt phạm vi", status: "PLANNED" },
  ],
  exceptions: [
    { id: "e1", critical: true, kind: "REPORTED_HEALTH", projectCode: "PRJ-103", detail: "Báo cáo phát hành gần nhất là Đỏ", owner: "Portfolio Manager" },
    { id: "e2", critical: true, kind: "FORECAST_OVERRUN", projectCode: "PRJ-103", detail: "Vượt ngân sách 100.000 EUR (11%)", owner: "Project Manager, IT Finance Controller" },
    { id: "e3", critical: true, kind: "RAID_EXPOSURE", projectCode: "PRJ-103", detail: "3 rủi ro và vấn đề cao hoặc nghiêm trọng", owner: "Project Manager" },
    { id: "e4", critical: false, kind: "FORECAST_OVERRUN", projectCode: "PRJ-110", detail: "Vượt ngân sách 5.000 EUR", owner: "Project Manager" },
    { id: "e5", critical: false, kind: "LATE_MILESTONE", projectCode: "PRJ-103", detail: "Hoàn tất ETL (10/12/2026)", owner: "Project Manager" },
    { id: "e6", critical: false, kind: "CLOSURE_CANDIDATE", projectCode: "PRJ-106", detail: "Đã giao xong: yêu cầu đóng dự án", owner: "Project Manager" },
    { id: "e7", critical: false, kind: "CLOSE_OUT", projectCode: "PRJ-108", detail: "Đã dừng nhưng vẫn còn người được phân bổ", owner: "Resource Manager, IT Finance Controller" },
  ],
  governance,
};

// Applies the proposals the Board confirmed (oldest first) the way the API would, then derives the totals
// again. Rejected proposals leave the project as it was.
export function applyBoardConfirmations(data: PortfolioDashboard, proposals: ProposalRecord[], decisions: Record<string, { result: "confirm" | "reject" }>): PortfolioDashboard {
  const confirmed = proposals.filter((x) => decisions[x.id]?.result === "confirm").sort((a, b) => a.at.localeCompare(b.at));
  if (!confirmed.length) return data;
  const list = data.projects.map((row) => confirmed.filter((x) => x.code === row.code).reduce(confirmedProject, row));
  const next = derive(list);
  return {
    ...data,
    projects: list,
    summary: { ...data.summary, delivery: next.delivery, finance: next.finance, benefits: next.benefits },
    portfolioAverageValue: next.portfolioAverageValue,
    lifecycleCounts: next.lifecycleCounts,
    rollups: next.rollups,
  };
}
