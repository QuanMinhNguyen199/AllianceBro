"use client";

import { useLocale, useTranslations } from "next-intl";
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { BudgetMetric, budgetHead } from "./budget-section";
import { StatusBadge, type StatusTone } from "@/components/shared/display/status-badge";
import { EmptyState } from "@/components/shared/feedback/empty-state";
import { EMPTY_VALUE, formatMoney } from "@/lib/formatters";
import type { BudgetReport as BudgetReportData, GlTreatment, ItemDetailGroup } from "../budget-types";
import { AnnualForecastChart, CompositionChart } from "./budget-charts";
import { GroupedTable } from "./grouped-table";
import { YearMatrixTable } from "./year-matrix-table";
import { Section } from "@/components/shared/display/section";
import { StatStrip } from "@/components/shared/display/stat-card";
import { noOrphan } from "@/lib/no-orphan";

const TREATMENT_TONE: Record<GlTreatment, StatusTone> = { EXPENSE: "success", CAPITALIZE: "info", PREPAID: "warning" };

export function BudgetReport({ data }: { data: BudgetReportData }) {
  const t = useTranslations("finance.budget");
  const locale = useLocale();
  const money = (value: number) => formatMoney(value, "EUR", locale);
  const { summary, fiscalYear, excludeDepreciation } = data;
  const forecastYears = data.forecast.years;

  const gl = data.glImpact;

  return (
    <div className="@container flex min-w-0 flex-col gap-5 lg:gap-6">
      <StatStrip>
        <BudgetMetric
          label={t(excludeDepreciation ? "report.kpiTotalExcl" : "report.kpiTotal", { year: fiscalYear })}
          value={money(summary.total)}
        />
        <BudgetMetric label={t("report.kpiOneTime")} value={money(summary.oneTime)} />
        <BudgetMetric label={t("report.kpiRecurring")} value={money(summary.recurring)} />
        <BudgetMetric label={t("report.kpiCapex")} value={money(summary.capex)} />
        <BudgetMetric
          label={t("report.kpiDepreciation")}
          value={money(summary.depreciation)}
        />
      </StatStrip>

      <div className="grid gap-4 @min-[62rem]:grid-cols-[1.4fr_1fr]">
        <Section
          title={t("report.chartForecast")}
        >
          <AnnualForecastChart data={data.annualForecast} selectedYear={fiscalYear} />
        </Section>
        <Section title={t("report.chartComposition")}>
          <CompositionChart
            total={summary.total}
            slices={[
              { label: t("report.sliceOneTime"), amount: summary.oneTime, share: summary.oneTimeShare, className: "text-primary" },
              { label: t("report.sliceRecurring"), amount: summary.recurring, share: summary.recurringShare, className: "text-success" },
              { label: t("report.sliceCapex"), amount: summary.capex, share: summary.capexShare, className: "text-warning" },
              {
                label: t("report.sliceDepreciation"),
                amount: summary.depreciation,
                share: summary.depreciationShare,
                className: "text-muted-foreground",
              },
            ]}
          />
        </Section>
      </div>

      <Section
        title={t("report.forecastTitle", { from: forecastYears[0], to: forecastYears[forecastYears.length - 1] })}
      >
        <YearMatrixTable
          caption={t("report.forecastTitle", { from: forecastYears[0], to: forecastYears[forecastYears.length - 1] })}
          firstHeader={t("costGroupHeader")}
          years={forecastYears}
          rows={data.forecast.rows.map((r) => ({ id: r.group, label: t(`groups.${r.group}`), amounts: r.amounts, total: r.total }))}
          totals={data.forecast.totals}
          grandTotal={data.forecast.grandTotal}
          highlightYear={fiscalYear}
          empty={<EmptyState />}
        />
        <YearMatrixTable
          caption={t("report.itSplitTitle")}
          firstHeader={t("report.itSplitTitle")}
          years={data.itSplit.years}
          rows={[
            { id: "it", label: t("itClass.IT"), amounts: data.itSplit.it, total: data.itSplit.itTotal },
            { id: "non-it", label: t("itClass.NON_IT"), amounts: data.itSplit.nonIt, total: data.itSplit.nonItTotal },
          ]}
          highlightYear={fiscalYear}
          empty={<EmptyState />}
        />
      </Section>

      <Section title={t("report.byBusinessCaseTitle")}>
        <YearMatrixTable
          caption={t("report.byBusinessCaseTitle")}
          firstHeader={t("businessCaseHeader")}
          years={data.byBusinessCase.years}
          rows={data.byBusinessCase.rows.map((r) => ({
            id: r.businessCaseId,
            label: (
              <span className="font-medium">{r.name}</span>
            ),
            amounts: r.amounts,
            total: r.total,
          }))}
          highlightYear={fiscalYear}
          empty={<EmptyState title={t("report.byBusinessCaseEmpty")} />}
        />
      </Section>

      <Section title={t("report.detailTitle", { year: fiscalYear })}>
        <GroupedTable<ItemDetailGroup["items"][number]>
          caption={t("report.detailTitle", { year: fiscalYear })}
          columns={[
            { id: "item", header: t("report.colItem"), cell: (r) => r.name },
            { id: "group", header: t("report.colGroup"), cell: (r) => t(`groups.${r.group}`) },
            { id: "type", header: t("report.colType"), cell: (r) => t(`types.${r.type}`) },
            { id: "amount", header: t("report.colAmount"), cell: (r) => money(r.amount), align: "right" },
          ]}
          groups={[...data.itemDetail]
            .sort((a, b) => a.code.localeCompare(b.code))
            .map((g) => ({
              id: g.businessCaseId,
              label: g.name,
              total: money(g.total),
              rows: g.items,
            }))}
          getRowId={(r) => r.id}
          expandLabel={t("report.showItems")}
          collapseLabel={t("report.hideItems")}
          empty={<EmptyState title={t("report.detailEmpty", { year: fiscalYear })} />}
        />
      </Section>

      <Section title={t("report.glTitle")}>
        {gl.rows.length ? (
          <Table className="tabular-nums">
            <caption className="sr-only">{t("report.glTitle")}</caption>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead className={budgetHead}>{t("report.colGl")}</TableHead>
                <TableHead className={budgetHead}>{t("report.colCostCenter")}</TableHead>
                <TableHead className={budgetHead}>{t("report.colTreatment")}</TableHead>
                {gl.years.map(year => <TableHead key={year} className={budgetHead + " text-right"}>{t("fy", { year })}</TableHead>)}
              </TableRow>
            </TableHeader>
            <TableBody>
              {gl.rows.map(row => (
                <TableRow key={row.id} className="h-table-row hover:bg-row-hover">
                  <TableCell className="min-w-36 px-3 whitespace-normal">{noOrphan(row.glAccount)}</TableCell>
                  <TableCell className="px-3 whitespace-nowrap">{row.costCenter ?? EMPTY_VALUE}</TableCell>
                  <TableCell className="px-3"><StatusBadge label={t(`treatment.${row.treatment}`)} tone={TREATMENT_TONE[row.treatment]} /></TableCell>
                  {row.amounts.map((amount, index) => <TableCell key={gl.years[index]} className="px-3 text-right">{money(amount)}</TableCell>)}
                </TableRow>
              ))}
            </TableBody>
            <TableFooter>
              <TableRow className="font-semibold hover:bg-transparent">
                <TableCell colSpan={3} className="px-3">{t("total")}</TableCell>
                {gl.totals.map((total, index) => <TableCell key={gl.years[index]} className="px-3 text-right">{money(total)}</TableCell>)}
              </TableRow>
            </TableFooter>
          </Table>
        ) : <EmptyState title={t("report.glEmpty")} />}
      </Section>
    </div>
  );
}
