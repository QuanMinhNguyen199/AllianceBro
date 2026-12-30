"use client";

import { useTranslations } from "next-intl";
import { Select, Switch } from "@mantine/core";
import { PageTabs } from "@/components/page-tabs";
import { EmptyState } from "@/components/shared/feedback/empty-state";
import type { BudgetReport as BudgetReportData, BusinessCaseBudget as BusinessCaseBudgetData, BusinessCaseOption } from "./budget-types";
import { BudgetReport } from "./components/budget-report";
import { BusinessCaseBudget, type CostItemActions } from "./components/business-case-budget";

export type BudgetTab = "report" | "business-case";

interface BudgetScreenProps {
  tab: BudgetTab;
  onTabChange: (tab: BudgetTab) => void;
  excludeDepreciation: boolean;
  onExcludeDepreciationChange: (value: boolean) => void;
  fiscalYear: number;
  onFiscalYearChange: (year: number) => void;
  report: BudgetReportData;
  businessCases: BusinessCaseOption[];
  businessCaseId: string | null;
  onBusinessCaseChange: (id: string) => void;
  businessCase: BusinessCaseBudgetData | null;
  costItemActions?: CostItemActions;
}

export function BudgetScreen(props: BudgetScreenProps) {
  const t = useTranslations("finance.budget");
  const { tab, report, businessCase } = props;

  return (
    <PageTabs
      label={t("title")}
      tabs={[
        { value: "report", label: t("tabReport") },
        { value: "business-case", label: t("tabBusinessCase") },
      ]}
      value={tab}
      onChange={value => {
        props.onTabChange(value as BudgetTab);
        document.getElementById("main-content")?.scrollTo({ top: 0 });
      }}
    >
      <h1 className="sr-only">{t("title")}</h1>
      <div className="flex flex-wrap items-center justify-between gap-3">
        {tab === "report" ? (
          <Select
            aria-label={t("fiscalYear")}
            className="sm:w-36"
            data={report.fiscalYearOptions.map(y => ({ value: String(y), label: t("fy", { year: y }) }))}
            value={String(props.fiscalYear)}
            onChange={v => v && props.onFiscalYearChange(Number(v))}
          />
        ) : (
          <Select
            aria-label={t("businessCase")}
            className="sm:w-96"
            data={props.businessCases.map(bc => ({ value: bc.businessCaseId, label: `${bc.code} · ${bc.name}` }))}
            value={props.businessCaseId ?? null}
            onChange={next => next && props.onBusinessCaseChange(next)}
            placeholder={t("chooseBusinessCase")}
          />
        )}
        <Switch checked={props.excludeDepreciation} onChange={e => props.onExcludeDepreciationChange(e.currentTarget.checked)} label={t("excludeDepreciation")} />
      </div>
      {tab === "report" ? (
        <BudgetReport data={report} />
      ) : businessCase ? (
        <BusinessCaseBudget key={businessCase.businessCaseId} data={businessCase} excludeDepreciation={props.excludeDepreciation} actions={props.costItemActions} />
      ) : (
        <EmptyState title={t("chooseBusinessCase")} />
      )}
    </PageTabs>
  );
}
