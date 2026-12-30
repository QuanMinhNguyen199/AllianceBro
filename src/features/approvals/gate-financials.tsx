import { Tabs } from "@mantine/core";
import { Check, TriangleAlert } from "lucide-react";
import { ApprovalTrail } from "./approval-trail";
import { FinanceQuality } from "./finance-panels";
import type { financeChecks } from "./finance-quality";
import { useFormatter, useTranslations } from "next-intl";
import { DataTable } from "@/components/shared/data-table/data-table";
import { panel } from "./review-components";
import type { ReviewRequest } from "./review-queue";
import { gateDetails } from "./gate-details";
import { StatCard, StatStrip } from "@/components/shared/display/stat-card";

const groups = ["project", "costs", "benefits"] as const;

export function GateFinancials({ item, checks, boardReviewer }: { boardReviewer?: string; item: ReviewRequest; checks?: ReturnType<typeof financeChecks> }) {
  const b = useTranslations("businessCases");
  const t = useTranslations("approvals");
  const fmt = useFormatter();
  const { totals, resources, financialLines, stale, summaryOnly, currency, mock } = gateDetails(item, !!checks);
  const board = boardReviewer !== undefined;
  const passed = checks?.every(check => check.ok) ?? true;
  const QualityIcon = passed ? Check : TriangleAlert;
  const money = (amount?: number, unit = currency) =>
    amount == null || !Number.isFinite(amount) ? "—" : fmt.number(amount) + " " + unit;
  const rowsFor = (key: typeof groups[number]) => {
    if (key === "project") return resources.map(r => ({
      name: r.name, detail: r.group + " · " + fmt.number(r.days) + " " + t("costDays") +
        (r.rate ? " × " + money(r.rate) + "/" + t("perDay") : ""),
      value: money(r.amount, item.form.currency),
    }));
    const lines = financialLines[key];
    if (summaryOnly && !lines.length) return [{ name: b(key), detail: t("totalOnly"), value: money(totals?.[key]) }];
    return lines.map(line => {
      const cycle = b(line.recurrence === "once" ? "once" : line.recurrence === "annual" ? "annual" : "monthly");
      const amount = line.amount.trim() ? Number(line.amount) : NaN;
      if (key === "costs") return {
        name: line.name,
        detail: cycle + " • " + (line.type === "depreciation" ? b("depreciation") : t("cashCost")),
        value: money(amount, item.form.currency),
      };
      const kpi = line.type === "kpi";
      const type = kpi ? t("nonFinancial") : line.type === "saving" ? t("cashSaving")
        : line.type === "avoided" ? b("avoided") : line.type === "revenue" ? b("revenue") : b("other");
      const unit = (["percentage", "hours", "days", "score", "number"] as const).find(u => u === line.unit);
      const value = Number.isFinite(amount) ? fmt.number(amount, { maximumFractionDigits: kpi ? 2 : 0 }) : "—";
      return {
        name: line.name,
        detail: type + " • " + cycle,
        value: kpi ? <span className="text-primary">{value} {unit ? b(unit) : line.unit}</span> : value,
      };
    });
  };
  if (!totals && (mock || board || (checks && item.financeDecision && !item.plan.projects.length))) return <p className={panel}>{t("ownerOnly")}</p>;
  return <>
    <StatStrip className="[&>*]:flex-[1_1_30%] min-[1700px]:[&>*]:flex-[1_1_10rem]">
      {([
        ["NPV", money(totals?.npv)],
        [stale ? t("rerunCost") : b("project"), money(totals?.project)],
        [board || checks ? b("costs") : t("opHorizon"), money(totals?.costs)],
        [board || checks ? b("benefits") : t("benefitHorizon"), money(totals?.benefits)],
        [b("payback"), totals?.months == null ? "—" : t("months", { count: totals.months })],
      ] as const).map(([label, value], index) => (
        <StatCard key={label} label={label} value={value}
          className={(index === 1 && stale ? "[&_dt]:text-danger " : "") + (index === 0 && totals && totals.npv < 0 ? "[&_dd]:text-danger" : "")} />
      ))}
    </StatStrip>
    <Tabs defaultValue={board ? "trail" : checks ? "quality" : "project"}
      className={"min-w-0 space-y-3 rounded-lg border bg-card p-3 " + (checks && !passed ? "has-[[data-quality]:not([style*=none])]:border-warning-border has-[[data-quality]:not([style*=none])]:bg-warning-subtle" : "")}>
      <Tabs.List aria-label={b("summary")} className="w-fit">
        {board && <Tabs.Tab value="trail">{t("trail")}</Tabs.Tab>}
        {checks && <Tabs.Tab value="quality" leftSection={<QualityIcon aria-hidden className={"size-4 " + (passed ? "text-success" : "text-warning")} />}>{t("qualityTab")}</Tabs.Tab>}
        {groups.map(key => <Tabs.Tab key={key} value={key}>{b(key)}</Tabs.Tab>)}
      </Tabs.List>
      {board && <Tabs.Panel value="trail"><ApprovalTrail item={item} reviewer={boardReviewer} /></Tabs.Panel>}
      {checks && <Tabs.Panel value="quality" data-quality><FinanceQuality checks={checks} /></Tabs.Panel>}
      {groups.map(key => (
        <Tabs.Panel key={key} value={key} className="min-w-0">
          <DataTable caption={b(key)} rows={rowsFor(key).map((row, id) => ({ ...row, id }))} getRowId={r => String(r.id)}
            columns={[
              { id: "name", header: t("costLine"), cell: r => r.name },
              { id: "detail", header: t("costDetail"), className: "w-[34%]", cell: r => r.detail },
              { id: "amount", header: t("costAmount"), align: "right", className: "w-36 whitespace-nowrap font-semibold", cell: r => r.value },
            ]} />
          {key === "costs" && !item.plan.operating && <p>{item.plan.reason}</p>}
        </Tabs.Panel>
      ))}
    </Tabs>
  </>;
}
