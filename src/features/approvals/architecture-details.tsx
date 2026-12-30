import type { ReactNode } from "react";
import { useFormatter, useTranslations } from "next-intl";
import { ChevronDown } from "lucide-react";
import { DataTable } from "@/components/shared/data-table/data-table";
import { FactStrip, RecordHeader } from "@/components/shared/display/record-header";
import { StatusBadge } from "@/components/shared/display/status-badge";
import { architectureCosts } from "./architecture-demo";
import { dueDate } from "./demo";
import { panel } from "./review-components";
import type { ReviewRequest } from "./review-queue";

// Which case this is and by when it needs an answer. Everything else waits in ArchitectureExtras.
export function ArchitectureHeader({ item, actions }: { item: ReviewRequest; actions?: ReactNode }) {
  const t = useTranslations("approvals");
  const d = useTranslations("demands");
  const fmt = useFormatter();
  const { decision } = item;
  const date = (value: number | Date) => fmt.dateTime(value, { day: "2-digit", month: "2-digit", year: "numeric" });
  return (
    <RecordHeader title={item.form.name} actions={actions} facts={[
      { label: d("status"), value: <StatusBadge tone={decision?.result === "return" ? "danger" : "neutral"} label={t(decision?.result ?? "pendingArch")} /> },
      { label: d("code"), value: item.code },
      decision ? { label: t("date"), value: date(decision.at) } : { label: t("due"), value: date(item.dueAt ?? dueDate(item.submittedAt)) },
    ]} />
  );
}

export function ArchitectureExtras({ item, reviewer }: { item: ReviewRequest; reviewer: string }) {
  const t = useTranslations("approvals");
  const b = useTranslations("businessCases");
  const d = useTranslations("demands");
  const fmt = useFormatter();
  const { form } = item;
  const { project, operating, currency, resources, costs } = architectureCosts(item);
  const money = (amount?: number) => amount == null ? "—" : fmt.number(amount) + " " + currency;
  const year = new Date(item.submittedAt).getFullYear();
  return (
    <details className={panel + " group"}>
      <summary className="flex cursor-pointer list-none items-center justify-between gap-3 rounded-sm text-card-title font-semibold hover:text-primary [&::-webkit-details-marker]:hidden">
        {t("extras")}
        <ChevronDown data-chevron aria-hidden className="size-4 shrink-0 text-muted-foreground group-open:rotate-180" />
      </summary>
      <div className="mt-4 space-y-5">
        <FactStrip facts={[
          { label: d("version"), value: "V" + item.revision },
          { label: t("round"), value: String(item.round ?? 1) },
          { label: d("owner"), value: form.owner },
          { label: b("sponsor"), value: form.sponsor || "—" },
          { label: t("horizon"), value: `${year}–${year + 4}` },
          { label: t("reviewer"), value: reviewer },
        ]} />
        {[
          { title: t("resourceBudget"), total: project, rows: resources.map(r => ({
            name: r.name, amount: r.amount, detail: r.group + " · " + fmt.number(r.days) + " " + b("days") +
              (r.rate ? " × " + money(r.rate) + "/" + t("perDay") : ""),
          })) },
          { title: t("operatingBudget"), total: operating, rows: costs.map(c => ({
            name: c.name, amount: c.amount,
            detail: b(c.recurrence === "once" ? "once" : c.recurrence === "monthly" ? "monthly" : "annual") + " · " + t("cashCost"),
          })) },
        ].map(({ title, total, rows }) => (
          <section key={title}>
            <h3 className="mb-2 flex flex-wrap justify-between gap-x-3 text-sm font-semibold"><span>{title}</span><span className="tabular-nums">{money(total)}</span></h3>
            {!!rows.length && <DataTable caption={title} rows={rows.map((row, id) => ({ ...row, id }))} getRowId={r => String(r.id)}
              columns={[
                { id: "line", header: t("costLine"), cell: r => r.name },
                { id: "detail", header: t("costDetail"), className: "w-72", cell: r => r.detail },
                { id: "amount", header: t("costAmount"), align: "right", className: "w-40 whitespace-nowrap", cell: r => money(r.amount) },
              ]} />}
          </section>
        ))}
        {!item.plan.operating && item.plan.reason && <p className="text-sm">{b("reason")} · {item.plan.reason}</p>}
      </div>
    </details>
  );
}
