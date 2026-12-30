import { useState } from "react";
import { useFormatter, useTranslations } from "@/classic/i18n";
import { ChevronDown } from "lucide-react";
import { DataTable } from "@/classic/components/shared/data-table/data-table";
import { StatusBadge } from "@/classic/components/shared/display/status-badge";
import { Button } from "@/classic/components/ui/button";
import { ArchitectureSummary } from "./architecture-summary";
import { architectureCosts } from "@/features/approvals/architecture-demo";
import { dueDate } from "@/features/approvals/demo";
import { panel, heading } from "./review-components";
import type { ReviewRequest } from "@/features/approvals/review-queue";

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
      <div className="flex flex-wrap justify-between gap-3">
        <div className="min-w-0 space-y-2">
          <h2 className="text-xl font-semibold wrap-anywhere">{form.name}</h2>
          <div className="flex flex-wrap gap-2">
            <StatusBadge tone="info" label={d("revision", { number: item.revision })} />
            <StatusBadge label={t("roundLabel", { number: item.round ?? 1 })} />
            <StatusBadge tone={!decision ? "warning" : decision.result === "return" ? "danger" : decision.result === "fit" ? "success" : "info"}
              label={t(decision?.result ?? "pendingArch")} />
          </div>
          <p className="text-sm text-muted-foreground wrap-anywhere">{d("owner")} · {form.owner} • {b("sponsor")} · {form.sponsor} • {form.currency} • {t("horizon")} {year}–{year + 4}</p>
        </div>
        <div className="text-sm sm:text-right">
          <p className="font-medium">{reviewer}</p>
          <p className="text-muted-foreground">{t("assignedReviewer")} · {t("due")} {due}</p>
        </div>
      </div>
      <div className="mt-5 grid items-center gap-3 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_auto]">
        {(["resourceBudget", "operatingBudget"] as const).map((key, index) => (
          <div className="h-full rounded-lg border bg-muted/50 p-4 text-sm text-muted-foreground" key={key}>
            {t(key)}
            <strong className="my-1 block text-xl font-semibold text-foreground">{money(index ? operating : project)}</strong>
            {t(index ? "operatingSpend" : "resourceSpend")}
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
