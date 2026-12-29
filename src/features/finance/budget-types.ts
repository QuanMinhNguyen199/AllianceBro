// shortcut: hand-written until ppm-api publishes openapi.json, then move to api-types.
// Every amount is in EUR and computed by the API, including totals, shares and the
// spread of cost items over fiscal years. Lists of amounts align with their `years` array.

export type CostGroup =
  | "PROJECT_COST"
  | "INFRASTRUCTURE"
  | "LICENSE"
  | "MAINTENANCE"
  | "SUPPORT"
  | "CAPEX"
  | "DEPRECIATION";

export type CostType = "ONE_TIME" | "RECURRING" | "LONG_TERM";
export type ItClassification = "IT" | "NON_IT";
export type GlTreatment = "EXPENSE" | "CAPITALIZE" | "PREPAID";

export interface ItSplit {
  total: number;
  it: number;
  nonIt: number;
}

export interface GroupYearRow {
  group: CostGroup;
  amounts: number[];
  total: number;
}

export interface YearMatrix {
  years: number[];
  rows: GroupYearRow[];
  totals: number[];
  grandTotal: number;
}

// ---------- IT Budget report ----------

export interface BudgetReportSummary extends ItSplit {
  oneTime: number;
  recurring: number;
  capex: number;
  depreciation: number;
  // ratios of `total`
  oneTimeShare: number;
  recurringShare: number;
  capexShare: number;
  depreciationShare: number;
}

export interface BusinessCaseYearRow {
  businessCaseId: string;
  code: string;
  name: string;
  amounts: number[];
  total: number;
}

export interface ItemDetailGroup {
  businessCaseId: string;
  code: string;
  name: string;
  total: number;
  items: { id: string; name: string; group: CostGroup; type: CostType; amount: number }[];
}

export interface GlImpactRow {
  id: string;
  glAccount: string;
  costCenter: string | null;
  treatment: GlTreatment;
  amounts: number[];
}

export interface BudgetReport {
  fiscalYear: number;
  fiscalYearOptions: number[];
  excludeDepreciation: boolean;
  businessCaseCount: number;
  lastFiscalYear: number;
  summary: BudgetReportSummary;
  annualForecast: { fiscalYear: number; amount: number }[];
  forecast: YearMatrix;
  itSplit: { years: number[]; it: number[]; nonIt: number[]; itTotal: number; nonItTotal: number };
  byBusinessCase: { years: number[]; rows: BusinessCaseYearRow[] };
  itemDetail: ItemDetailGroup[];
  glImpact: { years: number[]; rows: GlImpactRow[]; totals: number[] };
}

// ---------- Business Case tab ----------

export type ItPlanStatus = "IN_PLAN" | "NOT_APPROVED" | "AWAITING_FUNDING" | "READY" | "NEEDS_REVIEW";

export interface BusinessCaseOption {
  businessCaseId: string;
  code: string;
  name: string;
}

export interface CostItem {
  id: string;
  name: string;
  group: CostGroup;
  type: CostType;
  itClassification: ItClassification;
  amount: number;
  // "yyyy-mm"
  monthIncurred: string;
  years: number;
  firstFiscalYear: number;
  lastFiscalYear: number;
  // the CAPEX item a depreciation line belongs to
  sourceItemId: string | null;
}

export interface BusinessCaseBudget {
  businessCaseId: string;
  code: string;
  name: string;
  costCenter: string | null;
  firstFiscalYear: number;
  lastFiscalYear: number;
  status: ItPlanStatus;
  approvedBudget: number | null;
  oneTimeCapex: ItSplit;
  recurring: ItSplit;
  reconcile: {
    oneTime: { costItems: number; ok: boolean; overBy: number | null };
    run: { businessCase: number; lines: number; costItems: number; ok: boolean; delta: number };
  };
  openTasks: string[];
  items: CostItem[];
  matrix: YearMatrix;
}
