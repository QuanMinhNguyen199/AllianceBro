import { useTranslations } from "next-intl";
import type { StepProps } from "../plan";
import { FinancialLines } from "./financial-lines";
import { heading, panel } from "./collection";

export function OperationalCost(props: StepProps & { saveReason: () => void }) {
  const { plan, update, locked } = props;
  const t = useTranslations("businessCases");
  const tools = (
    <div className="flex flex-wrap items-center gap-2 text-sm">
      {t("operating")}
      {[true, false].map((value) => (
        <Button
          key={String(value)}
          variant={plan.operating === value ? "filled" : "default"}
          disabled={locked || (!value && !!plan.costs.length)}
          aria-pressed={value === plan.operating}
          onClick={() => { if (value !== plan.operating) update({ operating: value }); }}
        >
          {t(value ? "yes" : "no")}
        </Button>
      ))}
      {!locked && plan.operating && !!plan.costs.length && <span className="text-muted-foreground">{t("costsFirst")}</span>}
    </div>
  );
  if (plan.operating) return <FinancialLines {...props} kind="costs" tools={tools} />;
  return (
    <section className={panel}>
      <div className="flex flex-wrap justify-between gap-3"><h2 className={heading}>{t("costTitle")}</h2>{tools}</div>
      <label className="block space-y-2">
        <span className="text-sm font-medium">{t("reason")} *</span>
        <Textarea
          required
          readOnly={locked}
          value={plan.reason}
          onChange={(event) => update({ reason: event.target.value })}
          classNames={{ input: "min-h-28" }}
        />
      </label>
      {!locked && <Button disabled={!plan.reason.trim()} onClick={props.saveReason}>{t("saveReason")}</Button>}
    </section>
  );
}
import { Button, Textarea } from "@mantine/core";
