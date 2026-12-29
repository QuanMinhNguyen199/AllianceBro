import type {
  BudgetReport,
  BusinessCaseBudget,
  BusinessCaseOption,
  CostGroup,
  CostItem,
  CostType,
  GlTreatment,
  ItClassification,
  YearMatrix,
} from "./budget-types";
import { noChanges, type CostItemChanges, type CostItemRecord } from "./budget-changes";

// Sample data standing in for ppm-api. The spreading below imitates what the API will compute
// so the screens can be reviewed; it is not the source of truth for any business rule.

const FIRST_YEAR = 2026;
const LAST_YEAR = 2036;
const ALL_YEARS = Array.from({ length: LAST_YEAR - FIRST_YEAR + 1 }, (_, i) => FIRST_YEAR + i);
const GROUP_ORDER: CostGroup[] = ["PROJECT_COST", "INFRASTRUCTURE", "LICENSE", "MAINTENANCE", "SUPPORT", "CAPEX", "DEPRECIATION"];
const TYPE_OF: Record<CostGroup, CostType> = {
  PROJECT_COST: "ONE_TIME",
  INFRASTRUCTURE: "RECURRING",
  LICENSE: "RECURRING",
  MAINTENANCE: "RECURRING",
  SUPPORT: "RECURRING",
  CAPEX: "LONG_TERM",
  DEPRECIATION: "RECURRING",
};

type Seed = [name: string, group: CostGroup, amount: number, month: string, it?: ItClassification];

// Spreading rules the API will own: Project Cost in its year, CAPEX over the next 10 years,
// depreciation over its years, recurring groups every year to the last fiscal year.
const toItem = (r: CostItemRecord): CostItem => {
  const y0 = Number(r.monthIncurred.slice(0, 4));
  const years = r.group === "DEPRECIATION" ? (r.years ?? 3) : r.group === "CAPEX" ? 10 : r.group === "PROJECT_COST" ? 1 : LAST_YEAR - y0 + 1;
  const span: Record<CostGroup, [number, number]> = {
    PROJECT_COST: [y0, y0],
    CAPEX: [y0 + 1, y0 + 10],
    DEPRECIATION: [y0, y0 + years - 1],
    INFRASTRUCTURE: [y0, LAST_YEAR],
    LICENSE: [y0, LAST_YEAR],
    MAINTENANCE: [y0, LAST_YEAR],
    SUPPORT: [y0, LAST_YEAR],
  };
  const [firstFiscalYear, lastFiscalYear] = span[r.group];
  return {
    id: r.id,
    name: r.name,
    group: r.group,
    type: TYPE_OF[r.group],
    itClassification: r.itClassification,
    amount: r.amount ?? 0,
    monthIncurred: r.monthIncurred,
    years,
    firstFiscalYear,
    lastFiscalYear,
    sourceItemId: r.sourceItemId,
  };
};

const seedRecord = (bc: string, i: number, [name, group, amount, month, it = "IT"]: Seed, capexId: string | null): CostItemRecord => ({
  id: `${bc}-${i}`,
  name,
  group,
  itClassification: it,
  amount,
  monthIncurred: month,
  years: group === "DEPRECIATION" ? 3 : null,
  sourceItemId: group === "DEPRECIATION" ? capexId : null,
});

const amountIn = (ci: CostItem, year: number): number => {
  if (year < ci.firstFiscalYear || year > ci.lastFiscalYear) return 0;
  return ci.group === "CAPEX" ? ci.amount / 10 : ci.amount;
};

interface BcSeed extends BusinessCaseOption {
  costCenter: string | null;
  approvedBudget: number | null;
  runCost: number;
  runLines: number;
  inPlan: boolean;
  approved: boolean;
  openTasks: string[];
  seeds: Seed[];
}

const BUSINESS_CASES: BcSeed[] = [
  {
    businessCaseId: "bc-1", code: "DR-2026-014", name: "Nâng cấp CRM bán lẻ", costCenter: "CC-4050", approvedBudget: 420000,
    runCost: 96000, runLines: 4, inPlan: true, approved: true, openTasks: [],
    seeds: [
      ["Triển khai CRM", "PROJECT_COST", 260000, "2027-02"],
      ["Tích hợp hệ thống lõi", "PROJECT_COST", 90000, "2027-05"],
      ["Bản quyền CRM", "LICENSE", 48000, "2027-07"],
      ["Hạ tầng cloud", "INFRASTRUCTURE", 30000, "2027-07"],
      ["Hỗ trợ vận hành", "SUPPORT", 18000, "2027-07", "NON_IT"],
      ["Máy chủ dự phòng", "CAPEX", 60000, "2027-03"],
      ["Depreciation Máy chủ dự phòng (3 years)", "DEPRECIATION", 20000, "2028-01"],
    ],
  },
  {
    businessCaseId: "bc-2", code: "DR-2026-021", name: "Cổng khách hàng doanh nghiệp", costCenter: "CC-4070", approvedBudget: 185000,
    runCost: 40000, runLines: 2, inPlan: false, approved: true, openTasks: ["Add DR-2026-021 to the IT financial plan"],
    seeds: [
      ["Phát triển cổng", "PROJECT_COST", 150000, "2027-04"],
      ["Bản quyền nền tảng", "LICENSE", 24000, "2027-09"],
      ["Bảo trì ứng dụng", "MAINTENANCE", 16000, "2027-09"],
    ],
  },
  {
    businessCaseId: "bc-3", code: "DR-2026-033", name: "Data platform giai đoạn 2", costCenter: null, approvedBudget: null,
    runCost: 120000, runLines: 5, inPlan: false, approved: true, openTasks: [],
    seeds: [
      ["Kho dữ liệu", "PROJECT_COST", 540000, "2027-06"],
      ["Thiết bị lưu trữ", "CAPEX", 210000, "2027-06"],
      ["Hạ tầng phân tích", "INFRASTRUCTURE", 72000, "2028-01"],
    ],
  },
  {
    businessCaseId: "bc-4", code: "DR-2026-040", name: "Tự động hoá bồi thường", costCenter: "CC-4060", approvedBudget: 75000,
    runCost: 12000, runLines: 1, inPlan: true, approved: true, openTasks: [],
    seeds: [
      ["Bot xử lý hồ sơ", "PROJECT_COST", 58000, "2027-01"],
      ["Bản quyền RPA", "LICENSE", 12000, "2027-01", "NON_IT"],
    ],
  },
];

const GENERATED: Seed[] = [
  ["Nhân sự dự án (từ kế hoạch nguồn lực)", "PROJECT_COST", 40000, "2027-03"],
  ["Hỗ trợ sau go-live (từ chi phí vận hành)", "SUPPORT", 6000, "2027-09", "NON_IT"],
];

// Applies the session's changes the way the API would: overrides, deletions, additions, generation.
function itemsOf(bc: BcSeed, changes: CostItemChanges = noChanges): CostItem[] {
  const capexIndex = bc.seeds.findIndex((s) => s[1] === "CAPEX");
  const capexId = capexIndex >= 0 ? `${bc.code}-${capexIndex}` : null;
  const seeds = bc.seeds.map((s, i) => seedRecord(bc.code, i, s, capexId));
  const generated = changes.generated ? GENERATED.map((s, i) => seedRecord(`${bc.code}-gen`, i, s, null)) : [];
  return [...seeds, ...generated, ...changes.added]
    .filter((r) => !changes.deleted.includes(r.id))
    .map((r) => (changes.edited[r.id] ? { ...r, ...changes.edited[r.id] } : r))
    .map(toItem);
}

// Lines that "Generate from Business Case" would add; empty once generated.
export const generatedLineCount = (changes: CostItemChanges) => (changes.generated ? 0 : GENERATED.length);

function groupMatrix(items: CostItem[], years: number[], excludeDepreciation: boolean): YearMatrix {
  const rows = GROUP_ORDER.map((group) => {
    const amounts = years.map((y) => items.filter((ci) => ci.group === group).reduce((s, ci) => s + amountIn(ci, y), 0));
    return { group, amounts, total: amounts.reduce((s, a) => s + a, 0) };
  }).filter((r) => r.total > 0);
  const counted = rows.filter((r) => !excludeDepreciation || r.group !== "DEPRECIATION");
  const totals = years.map((_, i) => counted.reduce((s, r) => s + r.amounts[i], 0));
  return { years, rows, totals, grandTotal: totals.reduce((s, a) => s + a, 0) };
}

const split = (items: CostItem[]) => ({
  total: items.reduce((s, ci) => s + ci.amount, 0),
  it: items.filter((ci) => ci.itClassification === "IT").reduce((s, ci) => s + ci.amount, 0),
  nonIt: items.filter((ci) => ci.itClassification === "NON_IT").reduce((s, ci) => s + ci.amount, 0),
});

export const businessCaseOptionsFixture: BusinessCaseOption[] = BUSINESS_CASES.map(({ businessCaseId, code, name }) => ({
  businessCaseId,
  code,
  name,
}));

export function buildBusinessCaseBudgetFixture(
  businessCaseId: string,
  excludeDepreciation: boolean,
  changes: CostItemChanges = noChanges,
): BusinessCaseBudget {
  const seed = BUSINESS_CASES.find((b) => b.businessCaseId === businessCaseId) ?? BUSINESS_CASES[0];
  const bc = { ...seed, inPlan: seed.inPlan || changes.confirmed, openTasks: changes.confirmed ? [] : seed.openTasks };
  const items = itemsOf(seed, changes);
  const oneTimeCapex = split(items.filter((ci) => ci.type !== "RECURRING"));
  const recurring = split(items.filter((ci) => ci.type === "RECURRING" && (!excludeDepreciation || ci.group !== "DEPRECIATION")));
  const runItems = items.filter((ci) => ci.type === "RECURRING" && ci.group !== "DEPRECIATION").reduce((s, ci) => s + ci.amount, 0);
  const okOneTime = bc.approvedBudget !== null && oneTimeCapex.total <= bc.approvedBudget;
  const runDelta = runItems - bc.runCost;
  const okRun = Math.abs(runDelta) <= Math.max(1000, bc.runCost * 0.1);
  const status = bc.inPlan
    ? "IN_PLAN"
    : !bc.approved
      ? "NOT_APPROVED"
      : bc.approvedBudget === null
        ? "AWAITING_FUNDING"
        : okOneTime && okRun
          ? "READY"
          : "NEEDS_REVIEW";
  const nextYear = new Date().getFullYear() + 1;

  return {
    businessCaseId: bc.businessCaseId,
    code: bc.code,
    name: bc.name,
    costCenter: bc.costCenter,
    firstFiscalYear: nextYear,
    lastFiscalYear: LAST_YEAR,
    status,
    approvedBudget: bc.approvedBudget,
    oneTimeCapex,
    recurring,
    reconcile: {
      oneTime: {
        costItems: oneTimeCapex.total,
        ok: okOneTime,
        overBy: bc.approvedBudget !== null && !okOneTime ? oneTimeCapex.total - bc.approvedBudget : null,
      },
      run: { businessCase: bc.runCost, lines: bc.runLines, costItems: runItems, ok: okRun, delta: runDelta },
    },
    openTasks: bc.openTasks,
    items,
    matrix: groupMatrix(items, ALL_YEARS, excludeDepreciation),
  };
}

const GL_ROWS: { glAccount: string; costCenter: string | null; treatment: GlTreatment; base: number }[] = [
  { glAccount: "6422 · Chi phí phần mềm", costCenter: "CC-4050 · Bán lẻ", treatment: "EXPENSE", base: 182000 },
  { glAccount: "242 · Chi phí trả trước", costCenter: "CC-4070 · Doanh nghiệp", treatment: "PREPAID", base: 46000 },
  { glAccount: "2114 · Thiết bị IT", costCenter: "CC-4060 · Bồi thường", treatment: "CAPITALIZE", base: 27000 },
  { glAccount: "6274 · Khấu hao TSCĐ", costCenter: null, treatment: "EXPENSE", base: 20000 },
];

export function buildBudgetReportFixture(
  fiscalYear: number,
  excludeDepreciation: boolean,
  changesByCase: Record<string, CostItemChanges> = {},
): BudgetReport {
  const changesOf = (bc: BcSeed) => changesByCase[bc.businessCaseId] ?? noChanges;
  const planned = BUSINESS_CASES.filter((b) => b.inPlan || changesOf(b).confirmed);
  const items = planned.flatMap((bc) => itemsOf(bc, changesOf(bc)));
  const counted = items.filter((ci) => !excludeDepreciation || ci.group !== "DEPRECIATION");
  const inYear = (pred: (ci: CostItem) => boolean) =>
    items.filter(pred).reduce((s, ci) => s + amountIn(ci, fiscalYear), 0);

  const oneTime = inYear((ci) => ci.group === "PROJECT_COST");
  const recurring = inYear((ci) => ci.type === "RECURRING" && ci.group !== "DEPRECIATION");
  const capex = inYear((ci) => ci.group === "CAPEX");
  const depreciation = excludeDepreciation ? 0 : inYear((ci) => ci.group === "DEPRECIATION");
  const total = oneTime + recurring + capex + depreciation;
  const share = (v: number) => (total > 0 ? v / total : 0);
  const forecastYears = Array.from({ length: 10 }, (_, i) => fiscalYear + i);
  const sumIn = (list: CostItem[], y: number) => list.reduce((s, ci) => s + amountIn(ci, y), 0);
  const glYears = [fiscalYear, fiscalYear + 1, fiscalYear + 2];
  const glRows = GL_ROWS.map((r, i) => ({
    id: `gl-${i}`,
    glAccount: r.glAccount,
    costCenter: r.costCenter,
    treatment: r.treatment,
    amounts: glYears.map((y, k) => (y > LAST_YEAR ? 0 : Math.round(r.base * (1 - k * 0.15)))),
  }));

  return {
    fiscalYear,
    fiscalYearOptions: ALL_YEARS,
    excludeDepreciation,
    businessCaseCount: planned.length,
    lastFiscalYear: LAST_YEAR,
    summary: {
      total,
      it: inYear((ci) => ci.itClassification === "IT" && (!excludeDepreciation || ci.group !== "DEPRECIATION")),
      nonIt: inYear((ci) => ci.itClassification === "NON_IT" && (!excludeDepreciation || ci.group !== "DEPRECIATION")),
      oneTime,
      recurring,
      capex,
      depreciation,
      oneTimeShare: share(oneTime),
      recurringShare: share(recurring),
      capexShare: share(capex),
      depreciationShare: share(depreciation),
    },
    annualForecast: ALL_YEARS.filter((y) => y >= fiscalYear).map((y) => ({ fiscalYear: y, amount: sumIn(counted, y) })),
    forecast: groupMatrix(items, forecastYears, excludeDepreciation),
    itSplit: (() => {
      const it = forecastYears.map((y) => sumIn(counted.filter((ci) => ci.itClassification === "IT"), y));
      const nonIt = forecastYears.map((y) => sumIn(counted.filter((ci) => ci.itClassification === "NON_IT"), y));
      const sum = (list: number[]) => list.reduce((s, a) => s + a, 0);
      return { years: forecastYears, it, nonIt, itTotal: sum(it), nonItTotal: sum(nonIt) };
    })(),
    byBusinessCase: {
      years: ALL_YEARS,
      rows: planned.map((bc) => {
        const list = itemsOf(bc, changesOf(bc)).filter((ci) => !excludeDepreciation || ci.group !== "DEPRECIATION");
        const amounts = ALL_YEARS.map((y) => sumIn(list, y));
        return { businessCaseId: bc.businessCaseId, code: bc.code, name: bc.name, amounts, total: amounts.reduce((s, a) => s + a, 0) };
      }),
    },
    itemDetail: planned
      .map((bc) => {
        const list = itemsOf(bc, changesOf(bc))
          .map((ci) => ({ id: ci.id, name: ci.name, group: ci.group, type: ci.type, amount: amountIn(ci, fiscalYear) }))
          .filter((ci) => ci.amount > 0);
        return { businessCaseId: bc.businessCaseId, code: bc.code, name: bc.name, total: list.reduce((s, ci) => s + ci.amount, 0), items: list };
      })
      .filter((g) => g.items.length > 0),
    glImpact: { years: glYears, rows: glRows, totals: glYears.map((_, k) => glRows.reduce((s, r) => s + r.amounts[k], 0)) },
  };
}

export const DEFAULT_FISCAL_YEAR = Math.min(Math.max(new Date().getFullYear() + 1, FIRST_YEAR), LAST_YEAR);
