import { useTranslations } from "@/classic/i18n";
import { architectureChoices, emptyArchitecture, type ArchitectureChoice, type SolutionArchitecture } from "@/features/business-cases/architecture";
import { heading, panel } from "./review-components";

export function ArchitectureSummary({ value = emptyArchitecture }: { value?: SolutionArchitecture }) {
  const t = useTranslations("businessCases.solution");
  const missing = <span className="text-danger">{t("missing")}</span>;
  const text = (input: string) => input.trim() || missing;
  function choice(key: ArchitectureChoice) {
    const option = architectureChoices[key].find(option => option === value[key]);
    return option ? t(`options.${option}`) : missing;
  }

  const entries = [
    ["systems", text(value.systems)],
    ["integrations", text(value.integrations)],
    ["privacy", <>{choice("personalData")}{value.dataNote.trim() && " · " + value.dataNote}</>],
    ["technology", <>{choice("sourcing")} · {choice("hosting")}{value.product.trim() && " · " + value.product}</>],
    ["security", text(value.security)],
    ["reuse", text(value.reuse)],
  ] as const;

  return (
    <section className={panel}>
      <h2 className={heading}>{t("reviewTitle")}</h2>
      <dl className="mt-3 space-y-3 text-sm">
        {entries.map(([label, content]) => (
          <div key={label} className="grid gap-1 sm:grid-cols-[34%_1fr] sm:gap-3">
            <dt className="text-muted-foreground">{t(label)}</dt>
            <dd className="min-w-0 wrap-anywhere whitespace-pre-wrap">{content}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
