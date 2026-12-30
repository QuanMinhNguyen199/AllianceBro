import { Button, Checkbox } from "@mantine/core";
import { CheckCircle2, CircleAlert } from "lucide-react";
import { useTranslations } from "next-intl";
import { readiness, type StepProps, type Step } from "../plan";
import { CheckProgress } from "@/components/shared/display/check-progress";
import { approvalRoute, canSkipArchitecture } from "../demo";
import { heading, panel } from "./collection";
import { FinancialOverview } from "./simulation";

// Everything readiness looks at before a case can be submitted, in step order.
export const reviewItems = ["intake", "projects", "resources", "operational-cost", "benefits", "simulation", "fx"] as const;

export function Review({ data, plan, locked, update, revision, goTo }: StepProps & { revision: number; goTo: (step: Step) => void }) {
  const t = useTranslations("businessCases");
  const route = approvalRoute(plan);
  const checks = readiness(data, plan);
  const done = reviewItems.filter((key) => checks[key]).length;
  return (
    <>
      <div className="grid gap-4 lg:grid-cols-[1.5fr_1fr]">
        <section className={panel}>
          <h2 className={heading}>{t("before")}</h2>
          {!locked && <CheckProgress className="mt-3" label={t("reviewProgress", { count: done, total: reviewItems.length })} value={done} max={reviewItems.length} />}
          <ul className="divide-y">
            {reviewItems.map((key) => {
              const ok = checks[key];
              const Icon = ok ? CheckCircle2 : CircleAlert;
              return (
                <li key={key} data-card className="flex min-h-14 items-center gap-3 py-2">
                  <Icon aria-label={t(ok ? "complete" : "incomplete")} className={ok ? "size-5 shrink-0 text-success" : "size-5 shrink-0 text-warning"} />
                  <div className="mr-auto">
                    <strong className="font-semibold">{t(key)}{key === "fx" && " · " + data.currency}</strong>
                    {!ok && <p className="text-sm text-warning">{t(issue[key])}</p>}
                  </div>
                  {!ok && !locked && key !== "fx" && <Button variant="default" data-card-action onClick={() => goTo(key)}>{t("fix")}</Button>}
                </li>
              );
            })}
          </ul>
        </section>
        <section className={panel}>
          <h2 className={heading}>{t("route")} · V{revision}</h2>
          {!locked && canSkipArchitecture && (
            <Checkbox checked={!!plan.skipArchitecture} label={t("skipArchitecture")}
              onChange={(event) => update({ skipArchitecture: event.currentTarget.checked })} />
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
  "operational-cost": "needCosts", benefits: "needBenefits", simulation: "runNeeded", fx: "needFX",
} as const;
