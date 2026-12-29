// shortcut: hand-written until ppm-api exposes POST /projects/{code}/budget-changes. The Portfolio Manager
// decides it in Budget Changes.

export interface BudgetChangeInput {
  // EUR; positive asks for more, negative releases budget
  amount: number;
  reason: string;
  // the issue it was raised from, if any
  issueKey: string | null;
  // project that gives the budget, if any
  fromCode: string | null;
}

export interface BudgetChangeRecord extends BudgetChangeInput {
  id: string;
  code: string;
  at: string;
}

// The Portfolio Manager's decision on a PM request (budget change or closure), keyed by request id or code.
export interface GovernanceOutcome {
  approved: boolean;
  comment: string;
}

export type BudgetChangeError = "amount" | "reason" | "sameProject" | "release";

export function validateBudgetChange(input: BudgetChangeInput, code: string): BudgetChangeError | null {
  if (!Number.isInteger(input.amount) || input.amount === 0) return "amount";
  if (!input.reason.trim()) return "reason";
  if (input.fromCode === code) return "sameProject";
  // a donor project only makes sense when asking for more
  return input.fromCode && input.amount < 0 ? "release" : null;
}

// One open request per project, like the Canvas app.
export const openRequest = (records: BudgetChangeRecord[], outcomes: Record<string, GovernanceOutcome>, code: string) =>
  records.find((r) => r.code === code && !outcomes[r.id]) ?? null;

export function readBudgetChanges(raw: string | null): BudgetChangeRecord[] {
  if (!raw) return [];
  try {
    const data: unknown = JSON.parse(raw);
    return Array.isArray(data) ? data.filter((r): r is BudgetChangeRecord => !!r && typeof r === "object" && "code" in r && "amount" in r) : [];
  } catch {
    return [];
  }
}
