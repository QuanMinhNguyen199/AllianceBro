"use client";

import type { ReactNode } from "react";
import { useLocale, useTranslations } from "@/classic/i18n";
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from "@/classic/components/ui/table";
import { Boxes, CalendarClock, ChartNoAxesColumnDecreasing, FolderKanban, Wallet } from "lucide-react";
import { BudgetMetric, BudgetSection as Section, budgetHead } from "./budget-section";
import { StatusBadge, type StatusTone } from "@/classic/components/shared/display/status-badge";
import { EmptyState } from "@/classic/components/shared/feedback/empty-state";
import { EMPTY_VALUE, formatMoney, formatPercent } from "@/lib/formatters";
import type { BudgetReport as BudgetReportData, GlTreatment, ItemDetailGroup } from "@/features/finance/budget-types";
import { AnnualForecastChart, CompositionChart } from "./budget-charts";
import { GroupedTable } from "./grouped-table";
import { YearMatrixTable } from "./year-matrix-table";

const TREATMENT_TONE: Record<GlTreatment, StatusTone> = { EXPENSE: "success", CAPITALIZE: "info", PREPAID: "warning" };

export function BudgetReport({ data }: { data: BudgetReportData }) {
  const t = useTranslations("finance.budget");
  const locale = useLocale();
  const money = (value: number) => formatMoney(value, "EUR", locale);
  const share = (value: number) => t("report.share", { share: formatPercent(value, "ratio", locale) });
  const { summary, fiscalYear, excludeDepreciation } = data;
  const forecastYears = data.forecast.years;

  const gl = data.glImpact;

  return (
    <div className="@container flex min-w-0 flex-col gap-5 lg:gap-6">
      <div className="grid grid-cols-2 gap-3 @min-[66rem]:grid-cols-[1.4fr_repeat(4,1fr)] [&>:first-child]:col-span-2 @min-[66rem]:[&>:first-child]:col-span-1">
        <BudgetMetric primary icon={Wallet}
          label={t(excludeDepreciation ? "report.kpiTotalExcl" : "report.kpiTotal", { year: fiscalYear })}
          value={money(summary.total)}
          hint={t("report.itNonIt", { it: money(summary.it), nonIt: money(summary.nonIt) })}
        />
        <BudgetMetric icon={FolderKanban} label={t("report.kpiOneTime")} value={money(summary.oneTime)} hint={share(summary.oneTimeShare)} />
        <BudgetMetric icon={CalendarClock} label={t("report.kpiRecurring")} value={money(summary.recurring)} hint={share(summary.recurringShare)} />
        <BudgetMetric icon={Boxes} label={t("report.kpiCapex")} value={money(summary.capex)} hint={share(summary.capexShare)} />
        <BudgetMetric icon={ChartNoAxesColumnDecreasing}
          label={t("report.kpiDepreciation")}
          value={money(summary.depreciation)}
          hint={share(summary.depreciationShare)}
        />
      </div>

      <div className="grid gap-4 @min-[62rem]:grid-cols-[1.4fr_1fr]">
        <Card
          title={t("report.chartForecast")}
          description={t("report.chartForecastHint", { from: fiscalYear, to: data.lastFiscalYear })}
        >
          <AnnualForecastChart data={data.annualForecast} selectedYear={fiscalYear} />
        </Card>
        <Card title={t("report.chartComposition")} description={t("report.chartCompositionHint", { year: fiscalYear })}>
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
        </Card>
      </div>

      <Section
        title={t("report.forecastTitle", { from: forecastYears[0], to: forecastYears[forecastYears.length - 1] })}
        note={t(excludeDepreciation ? "report.forecastNoteExcl" : "report.forecastNote")}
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
              <div className="flex flex-col gap-0.5">
                <span className="font-medium">{r.code}</span>
                <span className="text-caption text-ink-secondary wrap-anywhere">{r.name}</span>
              </div>
            ),
            amounts: r.amounts,
            total: r.total,
          }))}
          highlightYear={fiscalYear}
          empty={<EmptyState description={t("report.byBusinessCaseEmpty")} />}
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
              label: g.code,
              summary: `${g.name} · ${t("report.itemCount", { count: g.items.length })}`,
              total: money(g.total),
              rows: g.items,
            }))}
          getRowId={(r) => r.id}
          expandLabel={t("report.showItems")}
          collapseLabel={t("report.hideItems")}
          empty={<EmptyState description={t("report.detailEmpty", { year: fiscalYear })} />}
        />
      </Section>

      <Section title={t("report.glTitle")} note={t("report.glHint")}>
        {gl.rows.length ? (
          <Table className="overflow-hidden rounded-t-lg border-b tabular-nums">
            <caption className="sr-only">{t("report.glTitle")}</caption>
            <TableHeader className="bg-accent">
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
                  <TableCell className="min-w-36 px-3 whitespace-normal">{row.glAccount}</TableCell>
                  <TableCell className="min-w-32 px-3 whitespace-normal">{row.costCenter ?? EMPTY_VALUE}</TableCell>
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
        ) : <EmptyState description={t("report.glEmpty")} />}
      </Section>
    </div>
  );
}

function Card({ title, description, children }: { title: string; description: string; children: ReactNode }) {
  return (
    <section className="flex min-w-0 flex-col gap-4 rounded-lg border bg-card p-4 xl:p-6">
      <div>
        <h2 className="text-card-title font-semibold">{title}</h2>
        <p className="text-caption text-ink-secondary">{description}</p>
      </div>
      {children}
    </section>
  );
}
