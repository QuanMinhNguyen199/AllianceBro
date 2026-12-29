// UI-side model for editing the cost items of one Business Case. Until ppm-api exists the changes are
// kept per Business Case in the browser session and applied by budget-fixtures (standing in for the API).

import type { CostGroup, ItClassification } from "./budget-types";

export const costGroups: CostGroup[] = ["PROJECT_COST", "INFRASTRUCTURE", "LICENSE", "MAINTENANCE", "SUPPORT", "CAPEX", "DEPRECIATION"];

export interface CostItemInput {
  name: string;
  group: CostGroup;
  itClassification: ItClassification;
  amount: number | null;
  // "yyyy-mm"
  monthIncurred: string;
  // depreciation only, 1..10
  years: number | null;
}

export interface CostItemRecord extends CostItemInput {
  id: string;
  sourceItemId: string | null;
}

export interface CostItemChanges {
  added: CostItemRecord[];
  edited: Record<string, CostItemInput>;
  deleted: string[];
  generated: boolean;
  confirmed: boolean;
}

export const noChanges: CostItemChanges = { added: [], edited: {}, deleted: [], generated: false, confirmed: false };

export type CostItemError = "enterName" | "enterAmount" | "chooseMonth" | "depreciationYears";

// Same order and rules as the Canvas form; the API validates again.
export function validateCostItem(input: CostItemInput): CostItemError | null {
  if (!input.name.trim()) return "enterName";
  if (input.amount === null || !(input.amount > 0)) return "enterAmount";
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(input.monthIncurred)) return "chooseMonth";
  if (input.group === "DEPRECIATION" && (input.years === null || input.years < 1 || input.years > 10 || !Number.isInteger(input.years))) {
    return "depreciationYears";
  }
  return null;
}

export const isRecurringGroup = (group: CostGroup) => group !== "PROJECT_COST" && group !== "CAPEX";

export function addItem(changes: CostItemChanges, record: CostItemRecord): CostItemChanges {
  return { ...changes, added: [...changes.added, record] };
}

export function editItem(changes: CostItemChanges, id: string, input: CostItemInput): CostItemChanges {
  // Items added in this session are edited in place; existing ones get an override.
  if (changes.added.some((a) => a.id === id)) {
    return { ...changes, added: changes.added.map((a) => (a.id === id ? { ...a, ...input } : a)) };
  }
  return { ...changes, edited: { ...changes.edited, [id]: input } };
}

export function deleteItems(changes: CostItemChanges, ids: string[]): CostItemChanges {
  const drop = new Set(ids);
  const edited = Object.fromEntries(Object.entries(changes.edited).filter(([id]) => !drop.has(id)));
  return {
    ...changes,
    added: changes.added.filter((a) => !drop.has(a.id)),
    edited,
    deleted: [...new Set([...changes.deleted, ...ids.filter((id) => !changes.added.some((a) => a.id === id))])],
  };
}

export function readBudgetChanges(raw: string | null): Record<string, CostItemChanges> {
  if (!raw) return {};
  try {
    const data: unknown = JSON.parse(raw);
    if (!data || typeof data !== "object" || Array.isArray(data)) return {};
    return Object.fromEntries(
      Object.entries(data as Record<string, Partial<CostItemChanges>>)
        .filter(([, v]) => v && typeof v === "object" && Array.isArray(v.added) && Array.isArray(v.deleted))
        .map(([k, v]) => [k, { ...noChanges, ...v } as CostItemChanges]),
    );
  } catch {
    return {};
  }
}

// "Depreciate" on a CAPEX line: a fixed 3-year depreciation from January next year, once per CAPEX item.
export function hasDepreciation(items: { sourceItemId: string | null }[], capexId: string) {
  return items.some((i) => i.sourceItemId === capexId);
}

export function depreciationRecord(capex: { id: string; name: string; amount: number; itClassification: ItClassification }, nextYear: number, id: string): CostItemRecord {
  return {
    id,
    name: `Depreciation ${capex.name} (3 years)`,
    group: "DEPRECIATION",
    itClassification: capex.itClassification,
    amount: Math.round((capex.amount / 3) * 100) / 100,
    monthIncurred: `${nextYear}-01`,
    years: 3,
    sourceItemId: capex.id,
  };
}
