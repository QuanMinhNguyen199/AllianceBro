import { AnnualResults } from "./annual-results";
import { simulatedPlan, simulationResult } from "@/features/business-cases/simulation-snapshot";
import { useState } from "react";
import { useFormatter, useTranslations } from "@/classic/i18n";
import { Button } from "@/classic/components/ui/button";
import type { Snapshot } from "@/features/approvals/workflow";
import { PagedTable } from "./paged-table";
import { exampleDiscount } from "@/features/business-cases/plan-demo";
import { readyToRun, type StepProps } from "@/features/business-cases/plan";
import { FormSelect } from "@/classic/components/shared/forms/form-select";
import { heading, panel } from "./collection";
import { cashLine } from "./financial-lines";
import { usePeriod } from "./projects";

const groups = ["projects", "operational-cost", "saving", "benefits"] as const;
export function FinancialOverview({ data, plan, expanded = false }: Pick<StepProps, "plan" | "data"> & { expanded?: boolean }) {
  const t = useTranslations("businessCases");
  const fmt = useFormatter();
  const period = usePeriod();
  const [filter, setFilter] = useState<string>("all");
  const candidate = (id: string) => plan.projects.find((p) => p.id === id)?.name ?? t("shared");
  const entries = [
    ...plan.resources.map((r) => ({
      id: r.id, group: "projects" as const, name: r.role, project: candidate(r.project),
      value: fmt.number(+r.effort) + " " + t("days"), period: r.rate,
    })),
    ...[...plan.costs, ...plan.benefits].map((r) => ({
      id: r.id, group: plan.costs.includes(r) ? "operational-cost" as const
        : r.type === "saving" ? "saving" as const : "benefits" as const,
      name: r.name, project: candidate(r.project),
      value: cashLine(r) ? fmt.number(+r.amount) + " " + data.currency : t("excluded"),
      period: period(r.start, r.end) + " · " + t(r.recurrence === "once" ? "once" : r.recurrence === "annual" ? "annual" : "monthly"),
    })),
  ];
  return (
    <details className={panel} open={expanded}>
      <summary className={heading + " cursor-pointer"}>{t(expanded ? "inputs" : "financial")} ({data.currency})</summary>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {groups.map((group) => (
          <button type="button" key={group} aria-pressed={group === filter}
            className="rounded-lg border bg-muted p-4 text-left text-sm hover:border-primary aria-pressed:border-primary aria-pressed:bg-accent"
            onClick={() => setFilter(group === filter ? "all" : group)}>
            {t(group)}<strong className="mt-1 block text-xl">{entries.filter((item) => item.group === group).length}</strong>
          </button>
        ))}
      </div>
      <div className="flex flex-wrap gap-2">
        {(["all", ...groups] as const).map((key) => (
          <Button key={key} type="button" size="sm" variant={key === filter ? "default" : "outline"}
            onClick={() => setFilter(key)}>{t(key)}</Button>
        ))}
      </div>
      <PagedTable key={filter} rows={entries.filter((entry) => filter === "all" || entry.group === filter)} getRowId={(entry) => entry.id}
        caption={t("inputs")} columns={[
          { id: "name", header: t("item"), cell: (r) => r.name },
          { id: "project", header: t("allocation"), cell: (r) => r.project },
          { id: "period", header: t("period"), cell: (r) => r.period },
          { id: "value", header: t("value"), cell: (r) => r.value },
        ]} />
    </details>
  );
}

export function Simulation({ data, plan, update, locked, revision, history = [] }: StepProps & {
  revision: number; history?: Snapshot[];
}) {
  const t = useTranslations("businessCases");
  const fmt = useFormatter();
  const [compare, setCompare] = useState("");
  const versions = history.map(entry => entry.revision).filter(number => number !== revision);
  const previous = history.find((entry) => entry.revision === Number(compare));
  const ready = readyToRun(data, plan);
  const result = simulationResult(plan, data.currency);
  const totals = result?.totals;
  return (
    <>
      {locked && !result && <p role="status" className={panel}>{t("noRun")}</p>}
      {!locked && <><p role="status" className="rounded-lg border border-warning-border bg-warning-subtle p-3 text-sm text-warning">
        {t(!ready ? "needInputs" : plan.simulated ? "example" : "runNeeded")}
      </p>
      <div className="grid items-center gap-4 md:grid-cols-[1.4fr_1fr_auto]">
        <div className={panel}><h2 className="text-sm text-muted-foreground">{t("policy")}</h2><strong>{t("policyValue")}</strong></div>
        <div className={panel}><h2 className="text-sm text-muted-foreground">{t("discount")}</h2>
          <strong>{fmt.number(exampleDiscount, { style: "percent", minimumFractionDigits: 2 })}</strong>
        </div>
        <Button type="button" disabled={!ready} onClick={() => update(simulatedPlan(plan, data.currency))}>{t("run")}</Button>
      </div></>}
      {!!versions.length && (
        <section className={panel}>
          <div className="flex flex-wrap items-center gap-3">
            <span className={heading}>V{revision} · {t("compare")}</span>
            <FormSelect aria-label={t("compare")} className="max-w-48" value={compare} onValueChange={setCompare}
              options={versions.map(n => ({ value: String(n), label: "V" + n }))} placeholder={t("select")} clearable />
          </div>
          {compare && (!previous ? <p role="status">{t("noSnapshot")}</p> :
            <Comparison current={plan} currency={data.currency} revision={revision} previous={previous} />)}
        </section>
      )}
      {result && totals && <section className={panel}>
        <h2 className={heading}>{t("simulation")} · V{revision} · {result.currency}</h2>
        <dl className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
          {(["project", "costs", "benefits", "npv"] as const).map(key => (
            <div key={key} className="rounded-lg bg-accent p-4 text-primary">
              <dt>{t(key)}</dt><dd className="text-xl font-semibold">{fmt.number(totals[key])}</dd>
            </div>
          ))}
          <div className="rounded-lg bg-success-subtle p-4 text-success">
            <dt>{t("payback")}</dt><dd className="text-xl font-semibold">
              {totals.months == null ? "—" : t("paybackMonths", { count: totals.months })}
            </dd>
          </div>
        </dl>
      </section>}
      <FinancialOverview data={data} plan={plan} expanded />
      {result && (result.years ? <AnnualResults years={result.years} currency={result.currency} />
        : <p role="status" className={panel}>{t("noYearDetails")}</p>)}
    </>
  );
}

function Comparison({ current, currency, revision, previous }: { currency: string; current: StepProps["plan"]; revision: number; previous: Snapshot }) {
  const t = useTranslations("businessCases");
  const fmt = useFormatter();
  const metrics = (plan: StepProps["plan"], currency: string) => ({
    projects: plan.projects.length, resources: plan.resources.length, costs: plan.costs.length, benefits: plan.benefits.length,
    npv: plan.simulated && plan.lockedTotals ? fmt.number(plan.lockedTotals.npv, { style: "currency", currency: plan.run?.currency ?? currency }) : "—",
    payback: plan.simulated && plan.lockedTotals?.months != null ? t("paybackMonths", { count: plan.lockedTotals.months }) : "—",
  });
  const left = metrics(current, currency);
  const right = metrics(previous.plan, previous.form.currency);
  const rows = (["projects", "resources", "costs", "benefits", "npv", "payback"] as const)
    .map((key) => ({ key, left: left[key], right: right[key] }));
  return (
    <>
      <p className="text-sm text-muted-foreground">{t("comparisonNote")} {t("example")}</p>
      <PagedTable rows={rows} getRowId={(row) => row.key} caption={t("compare")} columns={[
        { id: "item", header: t("item"), cell: (row) => t(row.key) },
        { id: "current", header: "V" + revision, cell: (row) => row.left },
        { id: "previous", header: "V" + previous.revision, cell: (row) => row.right },
      ]} />
      <FinancialOverview plan={previous.plan} data={previous.form} />
    </>
  );
}
