import { Checkbox, TextInput } from "@mantine/core";
import { CheckCircle2, Circle } from "lucide-react";
import { useTranslations } from "next-intl";
import { CheckProgress } from "@/components/shared/display/check-progress";
import type { SolutionArchitecture } from "@/features/business-cases/architecture";
import { architectureEmpty, architectureInfo } from "./architecture-info";
import { heading, panel } from "./review-components";
import { criteria, type Assessment, type Check } from "./workflow";

interface Props {
  value?: SolutionArchitecture;
  checks: Assessment["checks"];
  // Left out once the review is decided: the list is then read-only.
  onChange?: (key: typeof criteria[number], check: Check) => void;
  noteRequired?: boolean;
}

// Each criterion sits next to the part of the case that answers it, so nobody has to match two lists by hand.
export function ArchitectureChecklist({ value, checks, onChange, noteRequired = false }: Props) {
  const t = useTranslations("approvals");
  const empty = architectureEmpty(value);
  const count = criteria.filter((key) => checks[key].checked).length;
  return (
    <section className={panel}>
      <h2 className={heading}>{t("checklist")}</h2>
      {/* From xl the decision panel stays in view and shows the progress instead. */}
      <CheckProgress label={t("archProgress", { count, total: criteria.length })} value={count} max={criteria.length}
        className={onChange ? "sticky -top-page z-10 -mx-4 mt-1 bg-card px-4 py-2 lg:-mx-5 lg:px-5 xl:hidden" : "mt-3"} />
      {empty && <p className="mt-3 rounded-md border border-warning-border bg-warning-subtle px-3 py-2 text-sm text-warning">{t("archEmpty")}</p>}
      <ul className="mt-2 divide-y">
        {criteria.map((key) => {
          const check = checks[key];
          const Icon = check.checked ? CheckCircle2 : Circle;
          const required = noteRequired && !check.checked;
          return (
            <li key={key} className="space-y-2 py-3 text-sm">
              {onChange ? (
                <Checkbox checked={check.checked} label={t(key)} classNames={{ label: "font-medium" }}
                  onChange={(event) => onChange(key, { ...check, checked: event.currentTarget.checked })} />
              ) : (
                <p className="flex gap-3 font-medium">
                  <Icon className={"mt-0.5 size-4 shrink-0 " + (check.checked ? "text-success" : "text-muted-foreground")}
                    aria-label={t(check.checked ? "checked" : "unchecked")} />
                  {t(key)}
                </p>
              )}
              {!empty && <CriterionInfo criterion={key} value={value} />}
              {onChange ? (check.checked || check.note || required) && (
                <TextInput
                  className="ml-7"
                  aria-label={t("note") + " · " + t(key)}
                  placeholder={t(required ? "noteRequired" : "note")}
                  required={required}
                  value={check.note}
                  onChange={(event) => onChange(key, { ...check, note: event.currentTarget.value })}
                />
              ) : check.note && <p className="ml-7 wrap-anywhere">{t("note")}: {check.note}</p>}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function CriterionInfo({ criterion, value }: { criterion: typeof criteria[number]; value?: SolutionArchitecture }) {
  const t = useTranslations("approvals.archInfo");
  const s = useTranslations("businessCases.solution.options");
  const { given, missing } = architectureInfo(criterion, value);
  return (
    <ul className="ml-7 space-y-1">
      {given.map(({ key, text }) => (
        <li key={key} className="text-ink-secondary wrap-anywhere whitespace-pre-wrap">
          {key === "personalData" || key === "sourcing" || key === "hosting" ? t(key, { value: s(text as Parameters<typeof s>[0]) }) : text}
        </li>
      ))}
      {missing.map((key) => <li key={key} className="font-medium text-warning">{t(`missing.${key as "systems"}`)}</li>)}
    </ul>
  );
}
