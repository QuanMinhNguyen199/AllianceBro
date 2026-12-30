"use client";

import { useId, useState, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import { Button, Checkbox, Select, TextInput, Textarea } from "@mantine/core";
import { DatePicker } from "@/components/shared/forms/date-picker";
import { impactAreas, levels, validateRaid, type ImpactArea, type ImpactKind, type ProjectRisks, type RaidInput, type RaidType, type RiskResponse } from "../risk-model";

const RESPONSES: RiskResponse[] = ["MITIGATE", "AVOID", "TRANSFER", "ACCEPT"];
const EFFECTS: ImpactKind[] = ["AT_RISK", "DELAYED", "BLOCKED"];
const NO_AREA = "none";

interface RaidFormProps {
  code: string;
  type: RaidType;
  people: ProjectRisks["people"];
  tasks: ProjectRisks["openTasks"];
  // returns false when nothing was saved
  onSave: (input: RaidInput) => boolean;
  onCancel: () => void;
}

export function RaidForm({ code, type, people, tasks, onSave, onCancel }: RaidFormProps) {
  const t = useTranslations("projects.risks");
  const ids = {
    title: useId(),
    owner: useId(),
    severity: useId(),
    probability: useId(),
    area: useId(),
    response: useId(),
    description: useId(),
    plan: useId(),
    due: useId(),
    effect: useId(),
  };
  const [input, setInput] = useState<RaidInput>({
    type,
    title: "",
    ownerId: "",
    severity: "MEDIUM",
    likelihood: "MEDIUM",
    impactArea: null,
    response: "MITIGATE",
    description: "",
    plan: "",
    dueDate: "",
    taskIds: [],
    effect: "DELAYED",
  });
  const [error, setError] = useState<"titleOwner" | "failed" | null>(null);
  const set = <K extends keyof RaidInput>(key: K, value: RaidInput[K]) => setInput((f) => ({ ...f, [key]: value }));
  const risk = type === "RISK";

  function save() {
    const invalid = validateRaid(input);
    if (invalid) return setError(invalid);
    if (!onSave(input)) setError("failed");
  }

  const levelSelect = (id: string, value: string, onChange: (v: string) => void) => (
    <Select
      id={id}
      data={levels.map(l => ({ value: l, label: t(`level.${l}`) }))}
      value={value}
      onChange={next => next && onChange(next)}
    />
  );

  return (
    <section className="flex flex-col gap-4 min-w-0 rounded-lg border bg-card p-4 xl:p-5">
      <h2 className="text-card-title font-semibold">{t(risk ? "edit.formRisk" : "edit.formIssue", { code })}</h2>

      <div className="grid gap-3 md:grid-cols-2">
        <Field id={ids.title} label={t("edit.fieldTitle")} required>
          <TextInput
            id={ids.title}
            value={input.title}
            onChange={(e) => set("title", e.target.value)}
            error={error === "titleOwner" && !input.title.trim()}
          />
        </Field>
        <Field id={ids.owner} label={t("edit.fieldOwner")} required>
          <Select
            id={ids.owner}
            data={people.map(p => ({ value: p.id, label: p.name }))}
            value={input.ownerId}
            onChange={v => v && set("ownerId", v)}
            error={error === "titleOwner" && !input.ownerId}
            placeholder={t("edit.chooseOwner")}
          />
        </Field>
      </div>

      <div className="grid gap-3 @lg:grid-cols-2 @4xl:grid-cols-4">
        <Field id={ids.severity} label={t(risk ? "edit.fieldImpact" : "edit.fieldSeverity")}>
          {levelSelect(ids.severity, input.severity, (v) => set("severity", v as RaidInput["severity"]))}
        </Field>
        {risk ? (
          <Field id={ids.probability} label={t("edit.fieldProbability")}>
            {levelSelect(ids.probability, input.likelihood, (v) => set("likelihood", v as RaidInput["likelihood"]))}
          </Field>
        ) : (
          <Field id={ids.effect} label={t("edit.fieldEffect")}>
            <Select
              id={ids.effect}
              data={EFFECTS.map(e => ({ value: e, label: t(`health.${e}`) }))}
              value={input.effect}
              onChange={v => v && set("effect", v as ImpactKind)}
            />
          </Field>
        )}
        <Field id={ids.area} label={t("edit.fieldArea")}>
          <Select
            id={ids.area}
            data={[
              { value: NO_AREA, label: t("edit.noArea") },
              ...impactAreas.map(a => ({ value: a, label: t(`area.${a}`) })),
            ]}
            value={input.impactArea ?? NO_AREA}
            onChange={v => v && set("impactArea", v === NO_AREA ? null : (v as ImpactArea))}
          />
        </Field>
        {risk ? (
          <Field id={ids.response} label={t("edit.fieldResponse")}>
            <Select
              id={ids.response}
              data={RESPONSES.map(r => ({ value: r, label: t(`response.${r}`) }))}
              value={input.response}
              onChange={v => v && set("response", v as RiskResponse)}
            />
          </Field>
        ) : (
          <Field id={ids.due} label={t("edit.fieldDue")}>
            <DatePicker id={ids.due} value={input.dueDate} onValueChange={value => set("dueDate", value)} />
          </Field>
        )}
      </div>

      <Field id={ids.description} label={t("edit.fieldDescription")}>
        <Textarea id={ids.description} rows={2} value={input.description} onChange={(e) => set("description", e.target.value)} />
      </Field>
      <div className="grid gap-3 md:grid-cols-[1fr_12rem]">
        <Field id={ids.plan} label={t(risk ? "edit.fieldPlan" : "edit.fieldResolution")}>
          <Textarea id={ids.plan} rows={2} value={input.plan} onChange={(e) => set("plan", e.target.value)} />
        </Field>
        {risk && (
          <Field id={ids.due} label={t("edit.fieldDue")}>
            <DatePicker id={ids.due} value={input.dueDate} onValueChange={value => set("dueDate", value)} />
          </Field>
        )}
      </div>

      <fieldset className="flex flex-col gap-2">
        <legend className="mb-1.5 text-body font-medium">{t("edit.fieldTasks")}</legend>
        <div className="grid gap-2 @2xl:grid-cols-2 @5xl:grid-cols-3">
          {tasks.map((task) => (
            <Checkbox
              key={task.id}
              checked={input.taskIds.includes(task.id)}
              onChange={(e) => set("taskIds", e.currentTarget.checked ? [...input.taskIds, task.id] : input.taskIds.filter((x) => x !== task.id))}
              label={<><span className="text-ink-secondary">{task.wbs}</span> {task.name}</>}
            />
          ))}
        </div>
      </fieldset>

      {error && (
        <p role="alert" className="text-body text-danger">
          {t(`edit.${error}`)}
        </p>
      )}
      <div className="flex flex-wrap justify-end gap-2">
        <Button variant="default" onClick={onCancel} size="md">
          {t("edit.cancel")}
        </Button>
        <Button onClick={save} size="md">{t(risk ? "edit.saveRisk" : "edit.saveIssue")}</Button>
      </div>
    </section>
  );
}

function Field({ id, label, required = false, children }: { id: string; label: string; required?: boolean; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-body font-medium">
        {label}
        {required && <span className="text-danger"> *</span>}
      </label>
      {children}
    </div>
  );
}
