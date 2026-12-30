import { useState } from "react";
import { useFormatter, useTranslations } from "next-intl";
import { ChevronDown } from "lucide-react";
import { DataTable } from "@/components/shared/data-table/data-table";
import { StatusBadge } from "@/components/shared/display/status-badge";
import { Button } from "@/components/ui/button";
import { ArchitectureSummary } from "./architecture-summary";
import { architectureCosts } from "./architecture-demo";
import { dueDate } from "./demo";
import { panel, heading } from "./review-components";
import type { ReviewRequest } from "./review-queue";

export function ArchitectureDetails({ item, reviewer }: { item: ReviewRequest; reviewer: string }) {
  const t = useTranslations("approvals");
  const b = useTranslations("businessCases");
  const d = useTranslations("demands");
  const fmt = useFormatter();
  const [open, setOpen] = useState(false);
  const { form, decision } = item;
  const { project, operating, currency, resources, costs } = architectureCosts(item);
  const money = (amount?: number) => amount == null ? "—" : fmt.number(amount) + " " + currency;
  const year = new Date(item.submittedAt).getFullYear();
  const due = fmt.dateTime(item.dueAt ?? dueDate(item.submittedAt), { day: "2-digit", month: "2-digit", year: "numeric" });
  return <>
    <section className={panel}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="min-w-0 text-page-title font-semibold wrap-anywhere">{form.name}</h2>
        <StatusBadge tone={!decision ? "warning" : decision.result === "return" ? "danger" : decision.result === "fit" ? "success" : "info"}
          label={t(decision?.result ?? "pendingArch")} />
      </div>
      <dl className="mt-3 flex flex-wrap gap-x-6 gap-y-1 text-sm">
        {([
          [d("code"), item.code],
          [d("version"), d("revision", { number: item.revision })],
          [t("round"), String(item.round ?? 1)],
          [d("owner"), form.owner],
          [b("sponsor"), form.sponsor || "—"],
          [t("horizon"), `${year}–${year + 4}`],
          [t("reviewer"), reviewer],
          [t("due"), due],
        ] as const).map(([label, value]) => (
          <div key={label} className="flex gap-2 whitespace-nowrap">
            <dt className="text-muted-foreground">{label}</dt>
            <dd className="font-medium">{value}</dd>
          </div>
        ))}
      </dl>
      <div className="mt-5 grid items-center gap-3 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_auto]">
        {(["resourceBudget", "operatingBudget"] as const).map((key, index) => (
          <div className="text-sm text-muted-foreground" key={key}>
            {t(key)}
            <strong className="mt-1 block text-section font-semibold text-foreground">{money(index ? operating : project)}</strong>
          </div>
        ))}
        <Button variant="ghost" aria-expanded={open} onClick={() => setOpen(!open)} className="text-primary">
          {t(open ? "hideCosts" : "showCosts")}<ChevronDown className={open ? "rotate-180" : ""} />
        </Button>
      </div>
    </section>
    {open && [
      { title: t("resourceBudget"), rows: resources.map(r => ({
        name: r.name, amount: r.amount, detail: r.group + " · " + fmt.number(r.days) + " " + b("days") +
          (r.rate ? " × " + money(r.rate) + "/" + t("perDay") : ""),
      })) },
      { title: t("operatingBudget"), rows: costs.map(c => ({
        name: c.name, amount: c.amount,
        detail: b(c.recurrence === "once" ? "once" : c.recurrence === "monthly" ? "monthly" : "annual") + " · " + t("cashCost"),
      })) },
    ].map(({ title, rows }) => (
      <section className={panel} key={title}>
        <h3 className={heading + " mb-3"}>{title}</h3>
        <DataTable caption={title} rows={rows.map((row, id) => ({ ...row, id }))} getRowId={r => String(r.id)}
          columns={[
            { id: "line", header: t("costLine"), cell: r => r.name },
            { id: "detail", header: t("costDetail"), className: "w-72", cell: r => r.detail },
            { id: "amount", header: t("costAmount"), align: "right", className: "w-40 whitespace-nowrap", cell: r => money(r.amount) },
          ]} />
      </section>
    ))}
    {!item.plan.operating && <p className={panel}>{b("reason")} · {item.plan.reason}</p>}
    <ArchitectureSummary value={form.architecture} />
  </>;
}
