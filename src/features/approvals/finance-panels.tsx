import { Table } from "@mantine/core";
import { Check, ChevronDown, X } from "lucide-react";
import { useFormatter, useTranslations } from "next-intl";
import { TableFrame } from "@/components/shared/data-table/table-frame";
import { FactStrip } from "@/components/shared/display/record-header";
import { cashFlow, ownershipCost } from "./finance-data";
import type { financeChecks } from "./finance-quality";
import type { ReviewRequest } from "./review-queue";

type Checks = ReturnType<typeof financeChecks>;

// What needs a look comes first; the criteria that pass wait behind one line.
export function FinanceQuality({ checks }: { checks: Checks }) {
  const t = useTranslations("approvals");
  const unmet = checks.filter(({ ok }) => !ok);
  const met = checks.filter(({ ok }) => ok);
  if (!unmet.length) return <CheckList checks={met} />;
  return <div className="text-sm">
    <CheckList checks={unmet} />
    {!!met.length && <details className="group border-t">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-3 rounded-sm px-2 py-3 font-medium hover:text-primary [&::-webkit-details-marker]:hidden">
        {t("qualityMet")}
        <ChevronDown data-chevron aria-hidden className="size-4 shrink-0 text-muted-foreground group-open:rotate-180" />
      </summary>
      <CheckList checks={met} />
    </details>}
  </div>;
}

function CheckList({ checks }: { checks: Checks }) {
  const t = useTranslations("approvals");
  return <ul className="text-sm">
    {checks.map(({ key, ok }) => {
      const Icon = ok ? Check : X;
      return <li key={key} className="relative flex items-start gap-3 px-2 py-2">
        <Icon aria-hidden className={"size-5 shrink-0 " + (ok ? "text-muted-foreground" : "text-danger")} />
        <span className={ok ? undefined : "font-medium"}>{t(key)}</span>
        {ok ? <span className="sr-only">{t("qualityOk")}</span>
          : <strong className="ml-auto text-right font-medium whitespace-nowrap text-danger">{t("qualityCheck")}</strong>}
      </li>;
    })}
  </ul>;
}

export function FinanceFlow({ item, board }: { item: ReviewRequest; board?: boolean }) {
  const t = useTranslations("approvals");
  const fmt = useFormatter();
  const ownership = board ? ownershipCost(item) : undefined;
  const { currency, years, paid } = cashFlow(item);
  const mark = (year: number) => year === paid ? " bg-selected" : "";
  return <div className="space-y-4">
    <FactStrip className="px-2" facts={[
      { label: t("flowPaid"), value: paid ?? "—" },
      ...(ownership ? [
        { label: t("ownershipTotal"), value: `${fmt.number(ownership.total)} ${currency}` },
        { label: t("ownershipPeak"), value: `${ownership.year} · ${fmt.number(ownership.amount)} ${currency}` },
      ] : []),
    ]} />
    <TableFrame className="min-w-[36rem] table-fixed text-right tabular-nums">
      <caption className="sr-only">{t("flowByYear", { currency })}</caption>
      <Table.Thead><Table.Tr>
        <Table.Th scope="col" className="w-[24%] text-left">{currency}</Table.Th>
        {years.map(({ year }) => (
          <Table.Th scope="col" key={year} className={"text-right whitespace-nowrap" + mark(year) + (year === paid ? " text-primary" : "")}>
            {year}
          </Table.Th>
        ))}
      </Table.Tr></Table.Thead>
      <Table.Tbody>{(["flowBenefit", "flowCost", "flowNet", "flowCumulative"] as const).map((key, i) => (
        <Table.Tr key={key} data-static className={i === 3 ? "font-semibold" : undefined}>
          <Table.Th scope="row" className={"text-left whitespace-nowrap " + (i === 3 ? "font-semibold" : "font-normal")}>{t(key)}</Table.Th>
          {years.map(({ year, values }) => (
            <Table.Td key={year} className={"whitespace-nowrap" + mark(year)}>
              {values[i] === 0 ? "0" : fmt.number(values[i]) + "k"}
            </Table.Td>
          ))}
        </Table.Tr>
      ))}</Table.Tbody>
    </TableFrame>
  </div>;
}
