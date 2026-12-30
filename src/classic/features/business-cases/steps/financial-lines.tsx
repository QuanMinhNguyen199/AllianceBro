import { useFormatter, useTranslations } from "@/classic/i18n";
import { replaceItem, type Line, type StepProps } from "@/features/business-cases/plan";
import { Collection } from "./collection";
import { projectOptions, usePeriod } from "./projects";

import { costTypes } from "@/features/business-cases/plan-demo";

const benefitTypes = ["saving", "revenue", "avoided", "kpi"] as const;
const cycles = ["once", "monthly", "annual"] as const;
const units = ["number", "percentage", "hours", "days", "score"] as const;
const labels = [...benefitTypes, ...costTypes.it, ...costTypes.nonIT, ...cycles, ...units, "nonIT", "it"] as const;

export function cashLine(line: Line) {
  return !["kpi", "depreciation", "avoided"].includes(line.type);
}

export function FinancialLines({ plan, update, data, locked, kind, tools }: StepProps & {
  kind: "costs" | "benefits"; tools?: React.ReactNode;
}) {
  const t = useTranslations("businessCases");
  const format = useFormatter();
  const period = usePeriod();
  const benefit = kind === "benefits";
  const label = (key: string) => t(labels.find((item) => item === key) ?? "other");
  const options = (keys: readonly string[]) => keys.map((key) => ({ value: key, label: label(key) }));
  return (
    <Collection<Line> title={t(benefit ? "benefitTitle" : "costTitle")} add={t(benefit ? "addBenefit" : "addCost")}
      rows={plan[kind]} locked={locked} tools={tools}
      columns={[
        { id: "name", header: t(benefit ? "benefitName" : "description"), cell: (r) => (
          <>{r.name}<p className="text-muted-foreground">{plan.projects.find((p) => p.id === r.project)?.code ?? t("shared")}</p></>
        ) },
        { id: "type", header: t("type"), cell: (r) => label(r.type) },
        { id: "amount", header: t("value"), cell: (r) => format.number(+r.amount) + " " + (r.type === "kpi" ? label(r.unit) : data.currency) },
        { id: "period", header: t("period"), cell: (r) => <>{label(r.recurrence)}<p>{period(r.start, r.end)}</p></> },
        { id: "cash", header: t("cash"), cell: (r) => t(cashLine(r) ? "yes" : "no") },
        { id: "class", header: t("classification"), cell: (r) => r.type === "kpi" ? "—" : label(r.classification) },
      ]}
      blank={{ id: "", name: "", type: "", project: "", classification: "it", amount: "", unit: "",
        recurrence: benefit ? "once" : "annual", start: "", end: "" }}
      fields={(r) => [
        { key: "name", label: t(benefit ? "benefitName" : "description"), wide: true },
        ...(r.type === "kpi" ? [] : [{ key: "classification" as const, label: t("classification"), options: options(["it", "nonIT"]) }]),
        { key: "type", label: t("type"), options: options(benefit ? benefitTypes : costTypes[r.classification === "nonIT" ? "nonIT" : "it"]) },
        { key: "amount", label: r.type === "kpi" ? t("value") : t("amount") + " (" + data.currency + ")", type: "number" },
        ...(r.type === "kpi" ? [{ key: "unit" as const, label: t("metric"), options: options(units) }] : []),
        { key: "recurrence", label: t("cycle"), options: options(cycles) },
        { key: "start", label: t("start"), type: "date" },
        ...(r.recurrence === "once" ? [] : [{ key: "end" as const, label: t("end"), type: "date" as const, optional: true }]),
        { key: "project", label: t("allocation"), options: projectOptions(plan.projects), placeholder: t("shared"), optional: true },
      ]}
      change={(r, key) => ({ ...r,
        type: !benefit && key === "classification" ? "" : r.type,
        classification: r.type === "kpi" ? "" : key === "type" && !r.classification ? "it" : r.classification,
        end: r.recurrence === "once" ? "" : r.end, unit: r.type === "kpi" ? r.unit : "" })}
      validate={(r) => r.end && r.end < r.start ? t("badDates") : undefined}
      onSave={(r) => update({ [kind]: replaceItem(plan[kind], r) })}
      onDelete={(r) => update({ [kind]: plan[kind].filter((item) => item.id !== r.id) })}>
      <p className="text-sm text-muted-foreground">{t(benefit ? "benefitNote" : "costNote")}</p>
    </Collection>
  );
}
