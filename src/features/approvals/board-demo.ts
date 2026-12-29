import { reviewedVersion } from "./demo";
import { retentionVersion } from "./finance-demo";
import { ownerHistory } from "./owner-demo";
import type { ReviewRequest } from "./approval-queue";

const cases = [
  ["DEM-2026-0005", "Customer Retention & Loyalty Uplift", "Đặng Quang Quốc Toàn"],
  ["DEM-2026-0001", "Regulatory Resilience Program", "Helena Marchetti"],
  ["DEM-2026-0010", "Policy Administration Renewal", "Trần Minh Trí"],
  ["DEM-2026-0012", "QA E2E Claims Automation 1", "Trần Minh Trí"],
  ["DEM-2026-0002", "Financial Controls Integrity", "Richard Hensley"],
  ["DEM-2026-0004", "Customer Experience Foundation", "Julian Moreau"],
  ["DEM-261125-172605", "Claims Self-Service Portal", "Đặng Quang Quốc Toàn"],
  ["DEM-261124-011741", "E2E-2411 Arch Not Required", "Đặng Quang Quốc Toàn"],
  ["DEM-261124-105946", "E2E-2411 Arch Required", "Đặng Quang Quốc Toàn"],
];
const rounds = [
  [0, 2, 6], [0, 4, 10], [1, 2, 13], [2, 2, 12], [3, 1, 18],
  [4, 2, 25], [5, 2, 24], [6, 1, 25], [7, 1, 26], [8, 1, 27],
  [1, 3, 29], [2, 3, 30], [3, 2, 31], [4, 3, 32], [5, 3, 33],
  [6, 2, 34], [7, 2, 35], [8, 2, 36], [1, 4, 37],
];

export const boardHistory: ReviewRequest[] = rounds.map(([index, round, day], i) => {
  const [code, name, owner] = cases[index];
  if (index === 0 && round === 2) {
    // Same submitted V1 plan as Finance round 3, but the decisions belong to round 2.
    const history = ownerHistory.find(item => item.code === code && item.round === round)!;
    return {
      ...history, ...retentionVersion(code, name, owner), dueAt: Date.UTC(2026, 10, 11),
      boardDecision: { ...history.boardDecision!, comment: "Approved" },
    };
  }
  const at = Date.UTC(2026, 10, day, 8);
  return {
    code, round, revision: index === 5 ? 2 : 1, submittedAt: at - 86400000,
    dueAt: Date.UTC(2026, 10, 10 + i * 2, 8), ...(index === 0 ? retentionVersion(code, name, owner) : reviewedVersion(code, name, owner, index === 5 ? 2 : 1)),
    boardDecision: { at, result: "approved", comment: "", reviewer: "Board" },
  };
});
