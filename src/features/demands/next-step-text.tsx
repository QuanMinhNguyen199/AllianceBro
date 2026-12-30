import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";
import type { NextStep } from "./next-step";

const tones = { muted: "", warning: "font-medium text-warning", danger: "font-medium text-danger" };

// One line per case; the case page holds the detail.
export function NextStepText({ step }: { step: NextStep }) {
  const t = useTranslations("demands.next");
  const style = cn("whitespace-nowrap", step.kind === "review" ? tones[step.tone] : step.kind === "returned" && tones.warning);
  return (
    <span className={style}>
      {step.kind === "ready" ? t("ready")
        : step.kind === "draft" ? t("progress", { done: step.total - step.missing.length, total: step.total })
        : step.kind === "returned" ? (step.stage ? t("returnedBy", { stage: t(`stage.${step.stage}`) }) : "")
        : t(`stage.${step.stage}`) + " · " + (step.overdueDays === undefined
          ? t("waiting", { days: step.waitingDays }) : t("overdue", { days: step.overdueDays }))}
    </span>
  );
}
