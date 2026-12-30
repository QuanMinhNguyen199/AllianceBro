"use client";

import { useId } from "react";
import { useTranslations } from "@/classic/i18n";
import { CalendarDays, ChartColumn, Files } from "lucide-react";
import { HeaderTabs } from "@/classic/components/header-tabs";
import { EmptyState } from "@/classic/components/shared/feedback/empty-state";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/classic/components/ui/select";
import { Switch } from "@/classic/components/ui/switch";
import type { BudgetReport as BudgetReportData, BusinessCaseBudget as BusinessCaseBudgetData, BusinessCaseOption } from "@/features/finance/budget-types";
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
  const switchId = useId();
  const { tab, report, businessCase } = props;

  return (
    <HeaderTabs
      label={t("title")}
      tabs={[
        { value: "report", label: t("tabReport"), icon: ChartColumn },
        { value: "business-case", label: t("tabBusinessCase"), icon: Files, count: props.businessCases.length },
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
          <p className="text-sm text-ink-secondary">
            {t("report.header", { count: report.businessCaseCount, from: report.fiscalYear, to: report.lastFiscalYear })}
          </p>
        ) : (
          <Select value={props.businessCaseId ?? undefined} onValueChange={props.onBusinessCaseChange}>
            <SelectTrigger className="w-full min-w-0 bg-card data-[size=default]:h-10 sm:w-96 [&_[data-slot=select-value]]:block [&_[data-slot=select-value]]:truncate"
              aria-label={t("businessCase")}>
              <SelectValue placeholder={t("chooseBusinessCase")} />
            </SelectTrigger>
            <SelectContent position="popper" align="start" className="max-w-[calc(100vw-2rem)]">
              {props.businessCases.map(bc => (
                <SelectItem key={bc.businessCaseId} value={bc.businessCaseId}>
                  {bc.code} · {bc.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
        <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
          <div className="flex items-center gap-2" title={t("excludeDepreciationHint")}>
            <Switch id={switchId} checked={props.excludeDepreciation} onCheckedChange={props.onExcludeDepreciationChange} />
            <label htmlFor={switchId} className="cursor-pointer text-sm">{t("excludeDepreciation")}</label>
          </div>
          {tab === "report" && (
            <Select value={String(props.fiscalYear)} onValueChange={v => props.onFiscalYearChange(Number(v))}>
              <SelectTrigger className="w-full bg-card data-[size=default]:h-10 sm:w-36" aria-label={t("fiscalYear")}>
                <CalendarDays aria-hidden className="text-primary" />
                <SelectValue />
              </SelectTrigger>
              <SelectContent position="popper" align="end">
                {report.fiscalYearOptions.map(y => (
                  <SelectItem key={y} value={String(y)}>{t("fy", { year: y })}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        </div>
      </div>
      {tab === "report" ? (
        <BudgetReport data={report} />
      ) : businessCase ? (
        <BusinessCaseBudget key={businessCase.businessCaseId} data={businessCase} excludeDepreciation={props.excludeDepreciation} actions={props.costItemActions} />
      ) : (
        <div className="rounded-lg border bg-card"><EmptyState title={t("chooseBusinessCase")} /></div>
      )}
    </HeaderTabs>
  );
}
