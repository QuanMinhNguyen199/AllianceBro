import { Check, X } from "lucide-react";
import { useFormatter, useTranslations } from "@/classic/i18n";
import { cashFlow, ownershipCost } from "@/features/approvals/finance-data";
import type { financeChecks } from "@/features/approvals/finance-quality";
import type { ReviewRequest } from "@/features/approvals/review-queue";

export function FinanceQuality({ checks }: { checks: ReturnType<typeof financeChecks> }) {
  const t = useTranslations("approvals");
  return <ul className="space-y-1 text-sm">
    {checks.map(({ key, ok }) => {
      const Icon = ok ? Check : X;
      return <li key={key} className="flex items-start gap-3 px-2 py-2">
        <Icon aria-hidden className={"size-5 shrink-0 " + (ok ? "text-success" : "text-danger")} />
        <span>{t(key)}</span>
        <strong className={"ml-auto text-right " + (ok ? "text-success" : "text-danger")}>{t(ok ? "qualityOk" : "qualityCheck")}</strong>
      </li>;
    })}
  </ul>;
}

export function FinanceFlow({ item, board }: { item: ReviewRequest; board?: boolean }) {
  const t = useTranslations("approvals");
  const fmt = useFormatter();
  const ownership = board ? ownershipCost(item) : undefined;
  const { currency, years, paid } = cashFlow(item);
  return <div className="overflow-x-auto">
    <table className="w-full min-w-[490px] text-right text-sm [&_td]:px-2 [&_th]:px-2 [&_tr]:border-b">
      <caption className="mb-1 text-left font-semibold">
        {t("flowByYear", { currency })}
        {paid && <span className="ml-3 font-normal text-success">{t("paidYear", { year: String(paid) })}</span>}
        {ownership && <span className="ml-3 font-normal text-muted-foreground">
          {t("ownershipCost", { total: fmt.number(ownership.total), year: String(ownership.year), amount: fmt.number(ownership.amount) })}
        </span>}
      </caption>
      <thead><tr><th />{years.map(({ year }) => (
        <th scope="col" key={year} className={year === paid ? "bg-success-subtle" : ""}>{year}</th>
      ))}</tr></thead>
      <tbody>{(["flowBenefit", "flowCost", "flowNet", "flowCumulative"] as const).map((key, i) => (
        <tr key={key}>
          <th scope="row" className="text-left font-normal text-muted-foreground">{t(key)}</th>
          {years.map(({ year, values }) => {
            const n = values[i];
            const color = i < 2 ? "" : n < 0 ? "text-danger" : "text-success";
            return <td key={year} className={color + (i === 3 && year === paid ? " bg-success-subtle" : "")}>
              {n === 0 ? "0" : fmt.number(n) + "k"}
            </td>;
          })}
        </tr>
      ))}</tbody>
    </table>
  </div>;
}
