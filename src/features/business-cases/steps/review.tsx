import { CheckCircle2, CircleAlert } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { readiness, type StepProps, type Step } from "../plan";
import { steps } from "../model";
import { approvalRoute, canSkipArchitecture } from "../demo";
import { heading, panel } from "./collection";
import { FinancialOverview } from "./simulation";

export function Review({ data, plan, locked, update, revision, goTo }: StepProps & { revision: number; goTo: (step: Step) => void }) {
  const t = useTranslations("businessCases");
  const route = approvalRoute(plan);
  const checks = readiness(data, plan);
  return (
    <>
      <div className="grid gap-4 lg:grid-cols-[1.5fr_1fr]">
        <section className={panel}>
          <h2 className={heading}>{t("before")}</h2>
          <ul className="divide-y">
            {steps.map((key) => {
              if (key === "review") return null;
              const ok = checks[key];
              const Icon = ok ? CheckCircle2 : CircleAlert;
              return (
                <li key={key} className="flex min-h-14 items-center gap-3 py-2">
                  <Icon aria-label={t(ok ? "complete" : "incomplete")} className={ok ? "size-5 shrink-0 text-success" : "size-5 shrink-0 text-warning"} />
                  <div className="mr-auto">
                    <strong className="font-semibold">{t(key)}</strong>
                    {!ok && <p className="text-sm text-warning">{t(issue[key])}</p>}
                  </div>
                  {!ok && !locked && <Button type="button" variant="outline" onClick={() => goTo(key)}>{t("fix")}</Button>}
                </li>
              );
            })}
            {!checks.fx && <li className="flex min-h-14 items-center gap-3 py-2">
              <CircleAlert aria-hidden className="size-5 shrink-0 text-warning" />
              <p className="text-sm text-warning">{t("needFX")}</p>
            </li>}
          </ul>
        </section>
        <section className={panel}>
          <h2 className={heading}>{t("route")} · V{revision}</h2>
          {!locked && canSkipArchitecture && (
            <label className="flex cursor-pointer items-center gap-2 text-sm">
              <input type="checkbox" className="size-4 accent-primary" checked={!!plan.skipArchitecture}
                onChange={(event) => update({ skipArchitecture: event.target.checked })} />
              {t("skipArchitecture")}
            </label>
          )}
          <ol className="space-y-4">
            {route.map(({ gate }, i) => (
              <li className="flex items-center gap-3" key={gate}>
                <span className="grid size-8 shrink-0 place-items-center rounded-full bg-accent text-primary">{i + 1}</span>
                {t(gate)}
              </li>
            ))}
          </ol>
        </section>
      </div>
      <FinancialOverview plan={plan} data={data} expanded />
    </>
  );
}

const issue = {
  intake: "needIntake", projects: "needProjects", resources: "needRoles",
  "operational-cost": "needCosts", benefits: "needBenefits", simulation: "runNeeded",
} as const;
