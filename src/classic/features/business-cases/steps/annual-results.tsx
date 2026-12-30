import { useFormatter, useTranslations } from "@/classic/i18n";
import type { SimulationYear } from "@/features/business-cases/simulation-years";
import { heading, panel } from "./collection";
import { PagedTable } from "./paged-table";

const columns = ["year", "project", "costs", "runIT", "runNonIT", "benefits", "net", "cumulative", "present"] as const;

export function AnnualResults({ years, currency }: { years: SimulationYear[]; currency: string }) {
  const t = useTranslations("businessCases");
  const fmt = useFormatter();
  const peak = Math.max(1, ...years.flatMap(row => [row.benefits, row.project + row.costs]));
  const caption = t("yearDetails") + " · " + currency;
  const height = (amount: number) => Math.max(1, Math.round(84 * amount / peak));
  return (
    <section className={panel}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className={heading}>{t("cashFlow")} · {currency}</h2>
        <div className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-muted-foreground">
          <span className="flex items-center gap-2"><span className="size-2.5 rounded-sm bg-success" />{t("inflow")}</span>
          <span className="flex items-center gap-2"><span className="size-2.5 rounded-sm bg-primary" />{t("outflow")}</span>
        </div>
      </div>
      <div className="flex overflow-x-auto text-center text-xs tabular-nums sm:text-sm" aria-hidden>
        {years.map(row => {
          const costs = row.project + row.costs;
          return (
            <div className="min-w-14 flex-1 sm:min-w-24" key={row.year}>
              <div className="flex h-28 flex-col items-center justify-end gap-1 border-b">
                {row.benefits > 0 && <>{fmt.number(row.benefits)}
                  <span className="w-6 sm:w-9 rounded-t bg-success" style={{ height: height(row.benefits) }} /></>}
              </div>
              <div className="flex h-28 flex-col items-center gap-1">
                {costs > 0 && <><span className="w-6 sm:w-9 rounded-b bg-primary" style={{ height: height(costs) }} />
                  {fmt.number(costs)}</>}
              </div>
              <strong>{row.year}</strong>
            </div>
          );
        })}
      </div>
      <h3 className={heading}>{caption}</h3>
      <PagedTable<SimulationYear> rows={years} getRowId={row => String(row.year)} caption={caption}
        columns={columns.map(key => ({
          id: key, header: t(key === "benefits" ? "cashBenefit" : key), align: key === "year" ? "left" : "right",
          className: "px-2 sm:px-3 whitespace-nowrap tabular-nums",
          cell: row => {
            if (key === "year") return row.year;
            const n = row[key];
            if (key !== "net" && key !== "cumulative" && key !== "present") return fmt.number(n);
            return <span className={n < 0 ? "text-danger" : "text-success"}>
              {key === "net" && <span aria-hidden>{n < 0 ? "▼ " : "▲ "}</span>}
              {fmt.number(n, { signDisplay: key === "cumulative" ? "auto" : "always" })}
            </span>;
          },
        }))} />
    </section>
  );
}
