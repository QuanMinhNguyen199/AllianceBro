import { useState } from "react";
import { useFormatter, useTranslations } from "next-intl";
import { groups, rates, exampleQuote, deliveryQuote } from "../plan-demo";
import { replaceItem, type Resource, type StepProps } from "../plan";
import { Collection } from "./collection";
import { ProjectPicker } from "./projects";
import { noOrphan } from "@/lib/no-orphan";

export function Resources({ data, plan, locked, update }: StepProps) {
  const t = useTranslations("businessCases");
  const format = useFormatter();
  const [selected, select] = useState("");
  const project = plan.projects.find((p) => p.id === selected)?.id ?? plan.projects[0]?.id ?? "";
  const rateLabel = (rate: number) => format.number(rate, { style: "currency", currency: data.currency });
  const rows = plan.resources.filter((r) => r.project === project);
  const cost = (r: Resource) => r.amount ? Number(r.amount) : exampleQuote.find((q) => q.rate === r.rate && q.effort === r.effort)?.amount;
  const total = locked && plan.projects.length === 1 ? plan.lockedTotals?.project : deliveryQuote(rows);
  return (
    <Collection<Resource> key={project} title={t("resourcePlan")} add={t("addRole")} locked={locked} disabled={!project}
      tools={<ProjectPicker projects={plan.projects} value={project} select={select} />}
      rows={rows} nameOf={(r) => r.role}
      columns={[
        { id: "role", header: t("role"), cell: (r) => r.role },
        { id: "group", header: t("group"), cell: (r) => <div className="min-w-28 whitespace-normal">{noOrphan(r.group)}</div> },
        { id: "rate", header: t("location"), cell: (r) => r.rate },
        { id: "effort", header: t("effort"), cell: (r) => format.number(+r.effort) },
        { id: "price", header: t("rate"), cell: (r) => {
          const rate = rates.find((item) => item.name === r.rate);
          return rate ? rateLabel(rate.value) : +r.rate > 0 ? rateLabel(+r.rate) : "—";
        } },
        { id: "cost", header: t("lineCost"), cell: (r) => {
          const amount = cost(r);
          return amount === undefined ? "—" : rateLabel(amount);
        } },
      ]}
      blank={{ id: "", project, group: "", role: "", rate: "", effort: "" }}
      fields={(r) => [
        { key: "group", label: t("group"), options: groups.map((item) => item.name) },
        { key: "role", label: t("role"), options: groups.find((item) => item.name === r.group)?.roles ?? [] },
        { key: "rate", label: t("location"), wide: true, options: rates.map(({ name, value }) => ({
          value: name, label: name + " · " + rateLabel(value),
        })) },
        { key: "effort", label: t("effort"), type: "number", wide: true },
      ]}
      change={(r, key) => key === "group" ? { ...r, role: "" } : r}
      onSave={(r) => update({ resources: replaceItem(plan.resources, { ...r, amount: undefined }) })}
      onDelete={(r) => update({ resources: plan.resources.filter((item) => item.id !== r.id) })}>
      <p className="text-right font-semibold">{t("deliveryTotal")} · {total === undefined ? "—" : rateLabel(total)}</p>
      {!project && <p role="status" className="text-sm text-warning">{t("needProjects")}</p>}
    </Collection>
  );
}
