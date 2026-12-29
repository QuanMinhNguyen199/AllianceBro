import { queueSummary, type FundingReview } from "./funding-review";
import type { FundingOverview, FundingQueueItem } from "./types";

// Sample data for UI review until ppm-api exposes the funding endpoints. Not real projects.

type SampleProject = FundingQueueItem & { businessCaseCost: number; resourceCost: number };
const queue: SampleProject[] = [
  { projectId: "p-101", code: "PRJ-101", name: "Nâng cấp CRM bán lẻ", businessCaseName: "BC CRM 2027 v2", businessCaseCost: 420000, resourceCost: 260000, status: "AWAITING" },
  { projectId: "p-102", code: "PRJ-102", name: "Cổng khách hàng doanh nghiệp", businessCaseName: "BC Portal v1", businessCaseCost: 185000, resourceCost: 120000, status: "AWAITING_CONDITIONS" },
  { projectId: "p-103", code: "PRJ-103", name: "Data platform giai đoạn 2", businessCaseName: "BC Data v3", businessCaseCost: 910000, resourceCost: 540000, status: "RETURNED" },
  { projectId: "p-104", code: "PRJ-104", name: "Tự động hoá bồi thường", businessCaseName: null, businessCaseCost: 75000, resourceCost: 52000, status: "AWAITING" },
  ...Array.from({ length: 8 }, (_, i): SampleProject => ({
    projectId: `p-${110 + i}`,
    code: `PRJ-${110 + i}`,
    name: `Dự án mẫu ${110 + i}`,
    businessCaseName: `BC mẫu ${110 + i}`,
    businessCaseCost: 60000 + i * 35000,
    resourceCost: 40000 + i * 20000,
    status: i % 4 === 0 ? "AWAITING_CONDITIONS" : "AWAITING",
  })),
];

export const BUCKETS: FundingReview["buckets"] = [
  { code: "CTC", name: "Change the company", fiscalYear: 2027, pool: 2_000_000, committed: 1_420_000 },
  { code: "RTC", name: "Run the company", fiscalYear: 2027, pool: 800_000, committed: 760_000 },
  { code: "INNO", name: "Innovation fund", fiscalYear: null, pool: null, committed: 120_000 },
];

export const fundingOverviewFixture: FundingOverview = {
  summary: {
    ...queueSummary(queue),
    stoppedWithBudgetCount: 2,
  },
  queue,
  history: Array.from({ length: 14 }, (_, i) => {
    const go = i % 3 !== 1;
    return {
      id: `h-${i}`,
      decidedAt: new Date(Date.UTC(2026, 11, 22 - i, 3 + (i % 6), 15)).toISOString(),
      projectCode: `PRJ-0${60 + i}`,
      projectName: `Dự án đã xử lý ${60 + i}`,
      decision: go ? "GO" : "RETURNED",
      costCenterCode: go ? ["CC-4050", "CC-4060", "CC-4070"][i % 3] : null,
      allocatedBudget: go ? 90000 + i * 12500 : null,
      resolved: !go && i > 6,
      decidedBy: i % 5 === 0 ? null : "Trần Thị Bình",
      comment: go ? "Cấp đúng chi phí Business Case." : "Bucket không đủ ngân sách, cần Board quyết định lại.",
    };
  }),
  stopped: [
    { projectId: "p-050", code: "PRJ-050", name: "Ứng dụng đại lý cũ", budget: 300000, remaining: 112000, handling: null, targetBucketCode: null },
    { projectId: "p-051", code: "PRJ-051", name: "Thử nghiệm chatbot", budget: 80000, remaining: 25500, handling: "MOVE_TO_BUCKET", targetBucketCode: "INNO" },
  ],
  buckets: BUCKETS.map(({ code, name }) => ({ code, name })),
};


export const COST_CENTERS: FundingReview["costCenters"] = [
  { code: "CC-4030", name: "IT chung" },
  { code: "CC-4050", name: "Bán lẻ" },
  { code: "CC-4060", name: "Bồi thường" },
  { code: "CC-4070", name: "Doanh nghiệp" },
];

// Detail for one queued project; null when it is not in the queue.
export function buildFundingReviewFixture(projectId: string): FundingReview | null {
  const item = queue.find((q) => q.projectId === projectId);
  if (!item) return null;
  const oneOff = item.businessCaseCost - item.resourceCost;
  const shared = item.status === "AWAITING_CONDITIONS" ? { amount: 30000, projects: 3 } : null;
  return {
    projectId: item.projectId,
    code: item.code,
    name: item.name,
    plannedStart: "2027-02-01",
    plannedEnd: "2027-12-31",
    priority: item.businessCaseCost > 400000 ? "High" : "Medium",
    board: {
      businessCase: item.businessCaseName ?? item.name,
      withConditions: item.status === "AWAITING_CONDITIONS",
      decidedOn: "2026-12-12",
      fundingRequested: item.businessCaseCost,
      currency: item.code === "PRJ-102" ? "USD" : "EUR",
      rationale: "Phù hợp chiến lược số hoá, lợi ích rõ ràng.",
      conditions: item.status === "AWAITING_CONDITIONS" ? "Giai đoạn 2 cần Board duyệt lại sau khi có kết quả thí điểm." : null,
    },
    cost: { resources: item.resourceCost, oneOff: oneOff - (shared ? shared.amount / shared.projects : 0), sharedOneOff: shared, total: item.businessCaseCost },
    remaining: item.businessCaseCost,
    returned: item.status === "RETURNED",
    defaultBucket: "CTC",
    defaultCostCenter: item.code === "PRJ-102" ? "CC-4070" : "CC-4050",
    buckets: BUCKETS,
    costCenters: COST_CENTERS,
  };
}
