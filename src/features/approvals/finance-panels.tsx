import { Table } from "@mantine/core";
import { Check, X } from "lucide-react";
import { useId } from "react";
import { useFormatter, useTranslations } from "next-intl";
import { cashFlow, ownershipCost } from "./finance-data";
import type { financeChecks } from "./finance-quality";
import type { ReviewRequest } from "./review-queue";

export function FinanceQuality({ checks }: { checks: ReturnType<typeof financeChecks> }) {
  const t = useTranslations("approvals");
  return <ul className="space-y-1 text-sm">
    {checks.map(({ key, ok }) => {
      const Icon = ok ? Check : X;
      return <li key={key} className="relative flex items-start gap-3 px-2 py-2">
        <Icon aria-hidden className={"size-5 shrink-0 " + (ok ? "text-success" : "text-danger")} />
        <span>{t(key)}</span>
        {ok ? <span className="sr-only">{t("qualityOk")}</span>
          : <strong className="ml-auto text-right whitespace-nowrap text-danger">{t("qualityCheck")}</strong>}
      </li>;
    })}
  </ul>;
}

export function FinanceFlow({ item, board }: { item: ReviewRequest; board?: boolean }) {
  const t = useTranslations("approvals");
  const fmt = useFormatter();
  const ownership = board ? ownershipCost(item) : undefined;
  const titleId = useId();
  const { currency, years, paid } = cashFlow(item);
  return <div>
    {/* Outside the scroll area, so the payback year is never cut on a narrow screen. */}
    <p id={titleId} className="mb-1 flex flex-wrap gap-x-3 text-sm font-semibold">
      <span>{t("flowByYear", { currency })}</span>
      {paid && <span className="font-normal whitespace-nowrap text-success">{t("paidYear", { year: String(paid) })}</span>}
      {ownership && <span className="font-normal text-muted-foreground">
        {t("ownershipCost", { total: fmt.number(ownership.total), year: String(ownership.year), amount: fmt.number(ownership.amount) })}
      </span>}
    </p>
    <div className="relative overflow-x-auto">
    <Table aria-labelledby={titleId} className="w-full min-w-[490px] text-right text-sm [&_:is(td,th)]:h-auto [&_:is(td,th)]:py-0 [&_tr]:h-auto [&_tr]:border-b">
      <Table.Thead><Table.Tr><Table.Th />{years.map(({ year }) => (
        <Table.Th scope="col" key={year} className={"text-right" + (year === paid ? " bg-success-subtle" : "")}>{year}</Table.Th>
      ))}</Table.Tr></Table.Thead>
      <Table.Tbody>{(["flowBenefit", "flowCost", "flowNet", "flowCumulative"] as const).map((key, i) => (
        <Table.Tr key={key}>
          <Table.Th scope="row" className="text-left font-normal text-muted-foreground">{t(key)}</Table.Th>
          {years.map(({ year, values }) => {
            const n = values[i];
            const color = i < 2 ? "" : n < 0 ? "text-danger" : "text-success";
            return <Table.Td key={year} className={color + (i === 3 && year === paid ? " bg-success-subtle" : "")}>
              {n === 0 ? "0" : fmt.number(n) + "k"}
            </Table.Td>;
          })}
        </Table.Tr>
      ))}</Table.Tbody>
    </Table>
    </div>
  </div>;
}
