import type { BudgetChangeQueue } from "./budget-change-model";

// Sample governance requests for UI review until ppm-api exposes the budget change endpoints.

export const demoBudgetChanges: BudgetChangeQueue = {
  waiting: [
    {
      id: "g1",
      type: "BUDGET_CHANGE",
      projectCode: "PRJ-103",
      projectName: "Data platform giai đoạn 2",
      submittedAt: "2026-12-20",
      submittedBy: "Nguyễn Văn An",
      requestKey: "PRJ-103-I01",
      amount: 45000,
      allocatedBudget: 910000,
      spent: 610000,
      budgetAfter: 955000,
      reason: "Cần thêm môi trường tạm do nhà cung cấp cloud chậm bàn giao.",
    },
    {
      id: "g2",
      type: "CLOSURE",
      projectCode: "PRJ-106",
      projectName: "Chuẩn hoá tài khoản kế toán",
      submittedAt: "2026-12-18",
      submittedBy: "Trần Thị Bình",
      closureReason: null,
      allocatedBudget: 98000,
      finalCost: 95000,
      unspent: 3000,
      overBudget: null,
      handover: "Bàn giao vận hành cho nhóm Tài chính.\nCòn 1 lỗi nhỏ trên báo cáo tháng, đã ghi vào backlog.",
      lessonsLearned: "Nên chốt mẫu báo cáo sớm hơn.",
    },
    {
      id: "g3",
      type: "BUDGET_CHANGE",
      projectCode: "PRJ-104",
      projectName: "Tự động hoá bồi thường",
      submittedAt: "2026-12-10",
      submittedBy: null,
      requestKey: null,
      amount: -15000,
      allocatedBudget: 75000,
      spent: 20000,
      budgetAfter: 60000,
      reason: "Phạm vi giảm sau khi bỏ module báo cáo.",
    },
  ],
  decided: [
    { id: "h1", type: "BUDGET_CHANGE", projectCode: "PRJ-101", projectName: "Nâng cấp CRM bán lẻ", approved: true, decidedAt: "2026-12-05", amount: 20000, requestKey: "PRJ-101-I02", comment: null },
    { id: "h2", type: "CLOSURE", projectCode: "PRJ-109", projectName: "Nâng cấp hạ tầng mạng", approved: true, decidedAt: "2026-11-28", amount: null, requestKey: null, comment: null },
    { id: "h3", type: "BUDGET_CHANGE", projectCode: "PRJ-110", projectName: "Báo cáo quản trị rủi ro", approved: false, decidedAt: "2026-11-20", amount: 30000, requestKey: "PRJ-110-I01", comment: "Chưa đủ căn cứ, cần tách theo hạng mục." },
    { id: "h4", type: "CLOSURE", projectCode: "PRJ-107", projectName: "Thử nghiệm chatbot", approved: false, decidedAt: "2026-11-12", amount: null, requestKey: null, comment: "Còn hạng mục chưa bàn giao." },
  ],
};
