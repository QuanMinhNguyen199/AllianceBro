import type { ProjectOverview, ProjectRow } from "./model";

// Sample data for UI review until ppm-api exposes the project endpoints. Not real projects.

const p = (row: Partial<ProjectRow> & Pick<ProjectRow, "code" | "name" | "portfolio" | "deliveryModel">): ProjectRow => ({
  lifecycle: "IN_DELIVERY",
  phase: "EXECUTING",
  health: "GREEN",
  start: "2026-03-01",
  end: "2027-06-30",
  approvedBudget: 250000,
  actualSpend: 90000,
  spentRatio: 0.36,
  elapsedRatio: 0.4,
  spendSignal: null,
  nextMilestone: { name: "UAT hoàn tất", date: "2027-01-15", status: "PLANNED" },
  allMilestonesAchieved: false,
  lateMilestones: 0,
  openRisks: 2,
  highRisks: 0,
  ...row,
});

export const demoProjectOverview: ProjectOverview = {
  awaitingKickoff: 2,
  kpis: {
    statusReportsDue: 3,
    milestonesIn30Days: 5,
    milestonesAtRisk: 2,
    milestonesLate: 1,
    overdueTasks: 7,
    blockedTasks: 2,
    inProgressTasks: 4,
    bookingRequests: 4,
    declinedBookings: 1,
  },
  projects: [
    p({ code: "PRJ-101", name: "Nâng cấp CRM bán lẻ", portfolio: "Bán lẻ", deliveryModel: "Agile", health: "AMBER", approvedBudget: 420000, actualSpend: 260000, spentRatio: 0.62, elapsedRatio: 0.45, spendSignal: "AHEAD", openRisks: 4, highRisks: 1, nextMilestone: { name: "Go-live giai đoạn 1", date: "2027-01-08", status: "AT_RISK" } }),
    p({ code: "PRJ-102", name: "Cổng khách hàng doanh nghiệp", portfolio: "Doanh nghiệp", deliveryModel: "Waterfall", phase: "INITIATING", start: "2026-12-01", approvedBudget: 185000, actualSpend: 12000, spentRatio: 0.06, elapsedRatio: 0.05, openRisks: 1 }),
    p({ code: "PRJ-103", name: "Data platform giai đoạn 2", portfolio: "Dữ liệu", deliveryModel: "Agile", health: "RED", approvedBudget: 910000, actualSpend: 610000, spentRatio: 0.67, elapsedRatio: 0.5, spendSignal: "AHEAD", lateMilestones: 2, openRisks: 6, highRisks: 3, nextMilestone: { name: "Hoàn tất ETL", date: "2026-12-10", status: "MISSED" } }),
    p({ code: "PRJ-104", name: "Tự động hoá bồi thường", portfolio: "Bồi thường", deliveryModel: "Operational", approvedBudget: 75000, actualSpend: 20000, spentRatio: 0.27, elapsedRatio: 0.6, spendSignal: "BEHIND", openRisks: 0 }),
    p({ code: "PRJ-105", name: "Ứng dụng đại lý mới", portfolio: "Bán lẻ", deliveryModel: "Agile", health: null, phase: "AWAITING_KICKOFF", start: null, end: null, approvedBudget: 140000, actualSpend: 0, spentRatio: 0, elapsedRatio: 0, nextMilestone: null, openRisks: 0 }),
    p({ code: "PRJ-106", name: "Chuẩn hoá tài khoản kế toán", portfolio: "Tài chính", deliveryModel: "Waterfall", phase: "CLOSING", approvedBudget: 98000, actualSpend: 95000, spentRatio: 0.97, elapsedRatio: 1, nextMilestone: null, allMilestonesAchieved: true, openRisks: 0 }),
    p({ code: "PRJ-107", name: "Thử nghiệm chatbot", portfolio: "Đổi mới", deliveryModel: "Agile", lifecycle: "DEFERRED", phase: "DEFERRED", health: "AMBER", approvedBudget: 60000, actualSpend: 18000, spentRatio: 0.3, elapsedRatio: 0.35, openRisks: 1 }),
    p({ code: "PRJ-108", name: "Ứng dụng đại lý cũ", portfolio: "Bán lẻ", deliveryModel: "Waterfall", lifecycle: "STOPPED", phase: "STOPPED", health: "RED", approvedBudget: 300000, actualSpend: 188000, spentRatio: 0.63, elapsedRatio: 0.7, openRisks: 0 }),
    p({ code: "PRJ-109", name: "Nâng cấp hạ tầng mạng", portfolio: "Hạ tầng", deliveryModel: "Operational", lifecycle: "CLOSED", phase: "CLOSED", approvedBudget: 120000, actualSpend: 117000, spentRatio: 0.98, elapsedRatio: 1, nextMilestone: null, allMilestonesAchieved: true, openRisks: 0 }),
    p({ code: "PRJ-110", name: "Báo cáo quản trị rủi ro", portfolio: "Dữ liệu", deliveryModel: "Waterfall", approvedBudget: 160000, actualSpend: 70000, spentRatio: 0.44, elapsedRatio: 0.42, openRisks: 3, highRisks: 1, nextMilestone: { name: "Thiết kế dashboard", date: "2027-01-20", status: "PLANNED" } }),
  ],
  attention: [
    { id: "a1", severity: 1, order: 1, projectCode: "PRJ-103", kind: "MILESTONE_MISSED", message: "Hoàn tất ETL", when: "2026-12-10" },
    { id: "a2", severity: 1, order: 3, projectCode: "PRJ-103", kind: "RAID_HIGH", message: "Nhà cung cấp cloud chậm bàn giao môi trường", when: null },
    { id: "a3", severity: 1, order: 3, projectCode: "PRJ-101", kind: "RAID_HIGH", message: "Thiếu kiến trúc sư tích hợp", when: null },
    { id: "a4", severity: 1, order: 4, projectCode: "PRJ-103", kind: "STATUS_RED", message: "Báo cáo tình trạng gần nhất của Data platform giai đoạn 2 là Đỏ", when: "2026-12-19" },
    { id: "a5", severity: 2, order: 5, projectCode: "PRJ-101", kind: "SPEND_AHEAD", message: "Đã chi 62% ngân sách, mới qua 45% thời gian", when: null },
    { id: "a6", severity: 2, order: 6, projectCode: "PRJ-104", kind: "SPEND_BEHIND", message: "Đã chi 27% ngân sách, đã qua 60% thời gian", when: null },
    { id: "a7", severity: 2, order: 7, projectCode: "PRJ-101", kind: "MILESTONE_AT_RISK", message: "Go-live giai đoạn 1", when: "2027-01-08" },
    { id: "a8", severity: 2, order: 8, projectCode: "PRJ-110", kind: "RAID_MEDIUM", message: "Dữ liệu nguồn chưa đủ chất lượng", when: null },
  ],
  indicators: [
    {
      code: "PRJ-103",
      name: "Data platform giai đoạn 2",
      scores: {
        risk: { score: 3, reason: "6 rủi ro mở, cao nhất Critical" },
        issue: { score: 2, reason: "2 vấn đề mở, cao nhất High" },
        resource: { score: 2, reason: "1 phân bổ kết thúc trước dự án" },
        budget: { score: 3, reason: "Dự báo vượt ngân sách 45.000 EUR" },
        workDone: { score: 3, reason: "2 mốc trễ, 0 có rủi ro" },
      },
    },
    {
      code: "PRJ-101",
      name: "Nâng cấp CRM bán lẻ",
      scores: {
        risk: { score: 2, reason: "4 rủi ro mở, cao nhất High" },
        issue: { score: 0, reason: "Không có vấn đề mở" },
        resource: { score: 0, reason: "Phân bổ phủ hết thời gian dự án" },
        budget: { score: 2, reason: "Dự báo vượt ngân sách 8.000 EUR" },
        workDone: { score: 2, reason: "0 mốc trễ, 1 có rủi ro" },
      },
    },
    {
      code: "PRJ-110",
      name: "Báo cáo quản trị rủi ro",
      scores: {
        risk: { score: 2, reason: "3 rủi ro mở, cao nhất High" },
        issue: { score: 1, reason: "1 vấn đề mở, cao nhất Medium" },
        resource: { score: 0, reason: "Phân bổ phủ hết thời gian dự án" },
        budget: { score: 0, reason: "Dự báo bằng ngân sách" },
        workDone: { score: 0, reason: "Các mốc đúng kế hoạch" },
      },
    },
    {
      code: "PRJ-104",
      name: "Tự động hoá bồi thường",
      scores: {
        risk: { score: 0, reason: "Không có rủi ro mở" },
        issue: { score: 0, reason: "Không có vấn đề mở" },
        resource: { score: 3, reason: "Chưa có người được xác nhận" },
        budget: { score: 0, reason: "Dự báo bằng ngân sách" },
        workDone: { score: 0, reason: "Các mốc đúng kế hoạch" },
      },
    },
  ],
  indicatorsMore: 3,
  upcoming: [
    { id: "m1", date: "2027-01-08", projectCode: "PRJ-101", name: "Go-live giai đoạn 1", status: "AT_RISK" },
    { id: "m2", date: "2027-01-10", projectCode: "PRJ-102", name: "Chốt phạm vi", status: "PLANNED" },
    { id: "m3", date: "2027-01-15", projectCode: "PRJ-104", name: "UAT hoàn tất", status: "PLANNED" },
    { id: "m4", date: "2027-01-20", projectCode: "PRJ-110", name: "Thiết kế dashboard", status: "PLANNED" },
  ],
};
