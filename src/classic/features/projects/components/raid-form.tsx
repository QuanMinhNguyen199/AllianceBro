"use client";

import { useId, useState, type ReactNode } from "react";
import { useTranslations } from "@/classic/i18n";
import { Button } from "@/classic/components/ui/button";
import { Checkbox } from "@/classic/components/ui/checkbox";
import { DatePicker } from "@/classic/components/shared/forms/date-picker";
import { Input } from "@/classic/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/classic/components/ui/select";
import { Textarea } from "@/classic/components/ui/textarea";
import { impactAreas, levels, validateRaid, type ImpactArea, type ImpactKind, type ProjectRisks, type RaidInput, type RaidType, type RiskResponse } from "@/features/projects/risk-model";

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
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger id={id} className="w-full data-[size=default]:h-control">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {levels.map((l) => (
          <SelectItem key={l} value={l}>
            {t(`level.${l}`)}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );

  return (
    <section className="flex flex-col gap-4 min-w-0 rounded-lg border bg-card p-4 xl:p-5">
      <h2 className="text-card-title font-semibold">{t(risk ? "edit.formRisk" : "edit.formIssue", { code })}</h2>

      <div className="grid gap-3 md:grid-cols-2">
        <Field id={ids.title} label={t("edit.fieldTitle")} required>
          <Input
            id={ids.title}
            value={input.title}
            onChange={(e) => set("title", e.target.value)}
            aria-invalid={error === "titleOwner" && !input.title.trim()}
            className="h-control"
          />
        </Field>
        <Field id={ids.owner} label={t("edit.fieldOwner")} required>
          <Select value={input.ownerId} onValueChange={(v) => set("ownerId", v)}>
            <SelectTrigger id={ids.owner} className="w-full data-[size=default]:h-control" aria-invalid={error === "titleOwner" && !input.ownerId}>
              <SelectValue placeholder={t("edit.chooseOwner")} />
            </SelectTrigger>
            <SelectContent>
              {people.map((p) => (
                <SelectItem key={p.id} value={p.id}>
                  {p.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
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
            <Select value={input.effect} onValueChange={(v) => set("effect", v as ImpactKind)}>
              <SelectTrigger id={ids.effect} className="w-full data-[size=default]:h-control">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {EFFECTS.map((e) => (
                  <SelectItem key={e} value={e}>
                    {t(`health.${e}`)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
        )}
        <Field id={ids.area} label={t("edit.fieldArea")}>
          <Select value={input.impactArea ?? NO_AREA} onValueChange={(v) => set("impactArea", v === NO_AREA ? null : (v as ImpactArea))}>
            <SelectTrigger id={ids.area} className="w-full data-[size=default]:h-control">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={NO_AREA}>{t("edit.noArea")}</SelectItem>
              {impactAreas.map((a) => (
                <SelectItem key={a} value={a}>
                  {t(`area.${a}`)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        {risk ? (
          <Field id={ids.response} label={t("edit.fieldResponse")}>
            <Select value={input.response} onValueChange={(v) => set("response", v as RiskResponse)}>
              <SelectTrigger id={ids.response} className="w-full data-[size=default]:h-control">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {RESPONSES.map((r) => (
                  <SelectItem key={r} value={r}>
                    {t(`response.${r}`)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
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
            <label key={task.id} className="inline-flex items-center gap-2 text-body">
              <Checkbox
                checked={input.taskIds.includes(task.id)}
                onCheckedChange={(on) => set("taskIds", on ? [...input.taskIds, task.id] : input.taskIds.filter((x) => x !== task.id))}
              />
              <span className="text-ink-secondary">{task.wbs}</span> {task.name}
            </label>
          ))}
        </div>
      </fieldset>

      {error && (
        <p role="alert" className="text-body text-danger">
          {t(`edit.${error}`)}
        </p>
      )}
      <div className="flex flex-wrap justify-end gap-2">
        <Button className="h-control" variant="outline" onClick={onCancel}>
          {t("edit.cancel")}
        </Button>
        <Button className="h-control" onClick={save}>{t(risk ? "edit.saveRisk" : "edit.saveIssue")}</Button>
      </div>
      <p className="text-caption text-muted-foreground">{t("edit.demoNote")}</p>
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
