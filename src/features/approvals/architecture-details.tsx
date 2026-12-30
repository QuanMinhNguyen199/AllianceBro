import type { ReactNode } from "react";
import { useFormatter, useTranslations } from "next-intl";
import { ChevronDown } from "lucide-react";
import { DataTable } from "@/components/shared/data-table/data-table";
import { StatusBadge } from "@/components/shared/display/status-badge";
import { architectureCosts } from "./architecture-demo";
import { dueDate } from "./demo";
import { panel } from "./review-components";
import type { ReviewRequest } from "./review-queue";

function Facts({ rows }: { rows: readonly (readonly [string, string])[] }) {
  return (
    <dl className="flex flex-wrap gap-x-6 gap-y-1 text-sm">
      {rows.map(([label, value]) => (
        <div key={label} className="flex gap-2">
          <dt className="shrink-0 text-muted-foreground">{label}</dt>
          <dd className="font-medium">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

// Which case this is and by when it needs an answer. Everything else waits in ArchitectureExtras.
export function ArchitectureHeader({ item, actions }: { item: ReviewRequest; actions?: ReactNode }) {
  const t = useTranslations("approvals");
  const d = useTranslations("demands");
  const fmt = useFormatter();
  const { decision } = item;
  const date = (value: number | Date) => fmt.dateTime(value, { day: "2-digit", month: "2-digit", year: "numeric" });
  return (
    <header className="flex flex-wrap items-start justify-between gap-3">
      <div className="min-w-0 space-y-2">
        <h1 className="text-page-title font-semibold wrap-anywhere">{item.form.name}</h1>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-1">
          <StatusBadge tone={decision?.result === "return" ? "danger" : "neutral"} label={t(decision?.result ?? "pendingArch")} />
          <Facts rows={[
            [d("code"), item.code],
            decision ? [t("date"), date(decision.at)] : [t("due"), date(item.dueAt ?? dueDate(item.submittedAt))],
          ]} />
        </div>
      </div>
      {actions}
    </header>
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
        <ChevronDown aria-hidden className="size-4 shrink-0 text-muted-foreground group-open:rotate-180" />
      </summary>
      <div className="mt-4 space-y-5">
        <Facts rows={[
          [d("version"), d("revision", { number: item.revision })],
          [t("round"), String(item.round ?? 1)],
          [d("owner"), form.owner],
          [b("sponsor"), form.sponsor || "—"],
          [t("horizon"), `${year}–${year + 4}`],
          [t("reviewer"), reviewer],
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
