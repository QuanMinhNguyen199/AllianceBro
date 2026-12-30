import { useState } from "react";
import { useFormatter, useTranslations } from "@/classic/i18n";
import { units } from "@/features/business-cases/demo";
import { invalidParent, replaceItem, samplePhases, type Project, type Phase, type StepProps } from "@/features/business-cases/plan";
import { PagedTable } from "./paged-table";
import { FormSelect } from "@/classic/components/shared/forms/form-select";
import { initials } from "@/features/demands/model";
import { Collection, heading, panel } from "./collection";

export function projectOptions(projects: Project[]) {
  return projects.map(({ id, code, name }) => ({ value: id, label: code + " · " + name }));
}

export function ProjectPicker({ projects, value, select }: {
  projects: Project[]; value: string; select: (id: string) => void;
}) {
  const t = useTranslations("businessCases");
  return (
    <div className="flex min-w-0 items-center gap-2 text-sm whitespace-nowrap">
      {t("candidate")}
      <FormSelect aria-label={t("candidate")} className="max-w-64 flex-1" options={projectOptions(projects)}
        value={value} onValueChange={select} placeholder={t("none")} />
    </div>
  );
}

export function usePeriod() {
  const format = useFormatter();
  return (start: string, end: string) => [start, end].filter(Boolean)
    .map((date) => format.dateTime(new Date(date), { dateStyle: "short", timeZone: "UTC" })).join(" – ");
}

export function Projects({ plan, update, locked }: StepProps) {
  const t = useTranslations("businessCases");
  const period = usePeriod();
  const [selected, select] = useState("");
  const project = plan.projects.find((p) => p.id === selected) ?? plan.projects[0];
  const phases = plan.phases.filter((p) => p.project === project?.id).sort((a, b) => +a.order - +b.order);
  if (locked) {
    const date = (value: string) => value ? value.split("-").reverse().join("/") : "—";
    const month = (value: string) => date(value.slice(0, 7));
    return <>
      <section className={panel + " [&_tr:has([aria-pressed=true])]:bg-accent"}>
        <PagedTable rows={plan.projects} caption={t("candidates")} getRowId={p => p.id}
          columns={[
            { id: "candidate", header: t("candidate"), cell: p => (
              <button type="button" className="flex w-full items-center gap-3 text-left font-medium hover:underline"
                aria-pressed={p.id === project?.id} onClick={() => select(p.id)}>
                <span aria-hidden className="rounded-md bg-card p-2 text-xs text-primary">{p.code.slice(0, 3)}</span>
                {p.code} · {p.name}
              </button>
            ) },
            { id: "manager", header: t("manager"), className: "w-48", cell: p => p.manager || "—" },
            { id: "dates", header: t("dates"), className: "w-48 whitespace-nowrap", cell: p => month(p.start) + " – " + month(p.end) },
          ]} />
      </section>
      {project && <section className={panel}>
        <div aria-live="polite">
          <h2 className={heading}>{t("lockedSteps", { count: phases.length })}</h2>
          <p className="mt-1 text-sm text-muted-foreground">{project.code} · {project.name} · {date(project.start)} – {date(project.end)}</p>
        </div>
        <PagedTable key={project.id} rows={phases} caption={t("phases")} getRowId={p => p.id}
          columns={[
            { id: "name", header: t("stepName"), cell: p => [phases.find(parent => parent.id === p.parent)?.name, p.name].filter(Boolean).join(" / ") },
            { id: "order", header: t("order"), className: "w-24", cell: p => p.order },
            { id: "start", header: t("start"), className: "w-40", cell: p => date(p.start) },
            { id: "end", header: t("end"), className: "w-40", cell: p => date(p.end) },
          ]} />
      </section>}
    </>;
  }
  return (
    <>
      <Collection<Project> title={t("candidates")} add={t("addProject")} locked={locked} rows={plan.projects}
        columns={[
          { id: "name", header: t("candidate"), cell: (p) => (
            <button type="button" className="text-left font-semibold text-primary hover:underline" aria-pressed={p.id === project?.id}
              onClick={() => select(p.id)}>{p.code} · {p.name}</button>
          ) },
          { id: "scope", header: t("scope"), cell: (p) => <>{p.scope}{p.deliverables && <p className="text-sm text-muted-foreground">{p.deliverables}</p>}</> },
          { id: "manager", header: t("manager"), cell: (p) => p.manager || "—" },
          { id: "dates", header: t("dates"), cell: (p) => period(p.start, p.end) },
        ]}
        blank={{ id: "", code: "", name: "", scope: "", deliverables: "", start: "", end: "", manager: "" }}
        fields={() => [
          { key: "code", label: t("projectCode") }, { key: "name", label: t("projectName") },
          { key: "scope", label: t("scope"), type: "textarea" },
          { key: "deliverables", label: t("deliverables"), type: "textarea", optional: true },
          { key: "start", label: t("start"), type: "date" }, { key: "end", label: t("end"), type: "date" },
          {
            key: "manager", label: t("manager"), optional: true, wide: true, placeholder: t("chooseManager"),
            options: Object.keys(units).map(name => ({
              value: name, label: name,
              icon: <span aria-hidden className="mr-1 grid size-7 shrink-0 place-items-center rounded-full bg-accent text-xs font-semibold text-primary">{initials(name)}</span>,
            })),
          },
        ]}
        validate={(p) => {
          if (p.end < p.start) return t("badDates");
          if (plan.projects.some((item) => item.id !== p.id && item.code.trim().toLowerCase() === p.code.trim().toLowerCase())) return t("duplicate");
          if (plan.phases.some((item) => item.project === p.id && (item.start < p.start || item.end > p.end))) return t("phaseDates");
        }}
        onSave={(p) => {
          select(p.id);
          update({
            projects: replaceItem(plan.projects, p),
            phases: plan.projects.some((item) => item.id === p.id) ? plan.phases
              : [...plan.phases, ...samplePhases(p, [t("design"), t("develop"), t("deploy")])],
          });
        }}
        preventDelete={(p) => [...plan.resources, ...plan.costs, ...plan.benefits].some((line) => line.project === p.id) ? t("linked") : undefined}
        onDelete={(p) => update({
          projects: plan.projects.filter((item) => item.id !== p.id),
          phases: plan.phases.filter((item) => item.project !== p.id),
        })}>
        <p className="text-sm text-muted-foreground">{t("projectNote")}</p>
      </Collection>
      <Collection<Phase> key={project?.id} title={t("phases")} add={t("addPhase")} rows={phases} locked={locked} disabled={!project}
        tools={<ProjectPicker projects={plan.projects} value={project?.id ?? ""} select={select} />}
        columns={[
          { id: "name", header: t("phase"), cell: (p) => [phases.find((item) => item.id === p.parent)?.name, p.name].filter(Boolean).join(" / ") },
          { id: "order", header: t("order"), cell: (p) => p.order },
          { id: "dates", header: t("dates"), cell: (p) => period(p.start, p.end) },
          { id: "milestone", header: t("milestone"), cell: (p) => t(p.milestone === "yes" ? "yes" : "no") },
        ]}
        blank={{ id: "", name: "", project: project?.id ?? "", parent: "", order: String(phases.length + 1),
          start: project?.start ?? "", end: project?.end ?? "", milestone: "no" }}
        fields={(p) => [
          { key: "name", label: t("phase") }, { key: "order", label: t("order"), type: "integer" },
          { key: "start", label: t("start"), type: "date" }, { key: "end", label: t("end"), type: "date" },
          { key: "parent", label: t("parent"), optional: true, options: phases.filter((item) => item.id !== p.id)
            .map((item) => ({ value: item.id, label: item.name })) },
          { key: "milestone", label: t("milestone"), options: [{ value: "yes", label: t("yes") }, { value: "no", label: t("no") }] },
        ]}
        validate={(p) => {
          if (p.end < p.start) return t("badDates");
          if (p.start < project.start || p.end > project.end) return t("phaseDates");
          if (invalidParent(p, phases)) return t("badParent");
        }}
        preventDelete={(p) => phases.some((item) => item.parent === p.id) ? t("linked") : undefined}
        onSave={(p) => {
          const sorted = phases.filter((item) => item.id !== p.id);
          sorted.splice(+p.order - 1, 0, p);
          update({ phases: [...plan.phases.filter((item) => item.project !== p.project),
            ...sorted.map((item, index) => ({ ...item, order: String(index + 1) }))] });
        }}
        onDelete={(p) => update({ phases: [
          ...plan.phases.filter((item) => item.project !== p.project),
          ...phases.filter((item) => item.id !== p.id).map((item, i) => ({ ...item, order: String(i + 1) })),
        ] })} />
    </>
  );
}
