"use client";

import { useState } from "react";
import { NoAccess } from "@/classic/components/no-access";
import { addItem, deleteItems, depreciationRecord, editItem, noChanges } from "@/features/finance/budget-changes";
import {
  buildBudgetReportFixture,
  buildBusinessCaseBudgetFixture,
  businessCaseOptionsFixture,
  DEFAULT_FISCAL_YEAR,
  generatedLineCount,
} from "@/features/finance/budget-fixtures";
import { BudgetScreen, type BudgetTab } from "@/classic/features/finance/budget-screen";
import type { CostItemActions } from "@/classic/features/finance/components/business-case-budget";
import { useBudgetChanges } from "@/features/finance/mutations";
import { useMe } from "@/lib/me";
import { can } from "@/lib/permissions";

export default function BudgetPage() {
  const { data: me } = useMe();
  const [tab, setTab] = useState<BudgetTab>("report");
  const [fiscalYear, setFiscalYear] = useState(DEFAULT_FISCAL_YEAR);
  const [excludeDepreciation, setExcludeDepreciation] = useState(false);
  const [businessCaseId, setBusinessCaseId] = useState<string | null>(businessCaseOptionsFixture[0]?.businessCaseId ?? null);
  const { changesByCase, update } = useBudgetChanges();

  if (!can(me, "finance.budget.read")) return <NoAccess />;

  // shortcut: sample data plus this session's edits until ppm-api exposes GET /finance/budget
  // and /finance/budget/business-cases/{id}; the fixtures recompute totals the way the API will.
  const changes = (businessCaseId && changesByCase?.[businessCaseId]) || noChanges;
  const report = buildBudgetReportFixture(fiscalYear, excludeDepreciation, changesByCase ?? {});
  const businessCase = businessCaseId ? buildBusinessCaseBudgetFixture(businessCaseId, excludeDepreciation, changes) : null;

  const actions: CostItemActions | undefined =
    businessCaseId && changesByCase && can(me, "finance.budget.write")
      ? {
          save: (input, id) =>
            update(businessCaseId, (c) => (id ? editItem(c, id, input) : addItem(c, { ...input, id: crypto.randomUUID(), sourceItemId: null }))),
          remove: (ids) => update(businessCaseId, (c) => deleteItems(c, ids)),
          depreciate: (capex) =>
            update(businessCaseId, (c) => addItem(c, depreciationRecord(capex, businessCase?.firstFiscalYear ?? new Date().getFullYear() + 1, crypto.randomUUID()))),
          generate: () => {
            const count = generatedLineCount(changes);
            return update(businessCaseId, (c) => ({ ...c, generated: true })) ? count : null;
          },
          confirm: () => update(businessCaseId, (c) => ({ ...c, confirmed: true })),
        }
      : undefined;

  return (
    <BudgetScreen
      tab={tab}
      onTabChange={setTab}
      excludeDepreciation={excludeDepreciation}
      onExcludeDepreciationChange={setExcludeDepreciation}
      fiscalYear={fiscalYear}
      onFiscalYearChange={setFiscalYear}
      report={report}
      businessCases={businessCaseOptionsFixture}
      businessCaseId={businessCaseId}
      onBusinessCaseChange={setBusinessCaseId}
      businessCase={businessCase}
      costItemActions={actions}
    />
  );
}
