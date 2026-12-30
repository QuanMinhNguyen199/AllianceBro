"use client";

import { useId, useState, type ReactNode } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Button, Select, TextInput, Textarea } from "@mantine/core";
import { Section } from "@/components/shared/display/section";
import { DatePicker } from "@/components/shared/forms/date-picker";
import { formatDate } from "@/lib/formatters";
import {
  baselineBlock,
  isBaselined,
  validateMilestone,
  validateTask,
  type BaselineBlock,
  type ItemError,
  type MilestoneInput,
  type PlanSource,
  type TaskInput,
} from "../plan-edits";
import type { DeliveryMethod, ProjectPlan } from "../plan-model";

const METHODS: DeliveryMethod[] = ["WATERFALL", "AGILE", "OPERATIONAL", "CUSTOM"];
const SOURCES: PlanSource[] = ["TEMPLATE", "BUSINESS_CASE", "BLANK"];
const UNASSIGNED = "none";

// Each onSave returns false when nothing was saved.

export function PlanSetupCard({ onSave }: { onSave: (method: DeliveryMethod, source: PlanSource) => boolean }) {
  const t = useTranslations("projects.plan");
  const ids = { method: useId(), source: useId() };
  const [method, setMethod] = useState<DeliveryMethod | "">("");
  const [source, setSource] = useState<PlanSource>("TEMPLATE");
  const [error, setError] = useState<string | null>(null);

  function save() {
    if (!method) return setError(t("edit.chooseMethodError"));
    if (!onSave(method, source)) setError(t("edit.failed"));
  }

  return (
    <EditCard title={t("edit.setupTitle")}>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field id={ids.method} label={t("edit.fieldMethod")} required>
          <Select
            id={ids.method}
            data={METHODS.map(m => ({ value: m, label: t(`method.${m}`) }))}
            value={method}
            onChange={v => v && setMethod(v as DeliveryMethod)}
            error={!!error && !method}
            placeholder={t("edit.chooseMethod")}
          />
        </Field>
        <Field id={ids.source} label={t("edit.fieldSource")}>
          <Select
            id={ids.source}
            data={SOURCES.map(s => ({ value: s, label: t(`edit.source.${s}`) }))}
            value={source}
            onChange={v => v && setSource(v as PlanSource)}
          />
        </Field>
      </div>
      <ErrorLine text={error} />
      <div>
        <Button onClick={save}>{t("edit.setup")}</Button>
      </div>
    </EditCard>
  );
}

interface PlanItemFormProps {
  kind: "task" | "milestone";
  plan: ProjectPlan;
  onSaveTask: (input: TaskInput, reason: string) => boolean;
  onSaveMilestone: (input: MilestoneInput, reason: string) => boolean;
  onCancel: () => void;
}

export function PlanItemForm({ kind, plan, onSaveTask, onSaveMilestone, onCancel }: PlanItemFormProps) {
  const t = useTranslations("projects.plan.edit");
  const ids = { name: useId(), phase: useId(), who: useId(), start: useId(), end: useId(), effort: useId(), reason: useId() };
  const phases = plan.wbs.filter((w) => w.isPhase);
  const [task, setTask] = useState<TaskInput>({ phaseId: "", name: "", assigneeId: "", start: "", end: "", effortDays: 0 });
  const [reason, setReason] = useState("");
  const [error, setError] = useState<ItemError | "failed" | null>(null);
  const set = <K extends keyof TaskInput>(key: K, value: TaskInput[K]) => setTask((f) => ({ ...f, [key]: value }));
  const isTask = kind === "task";
  const baselined = isBaselined(plan.status);

  function save() {
    const milestone: MilestoneInput = { phaseId: task.phaseId, name: task.name, targetDate: task.end };
    const invalid = isTask ? validateTask(task, plan.status, reason) : validateMilestone(milestone, plan.status, reason);
    if (invalid) return setError(invalid);
    const saved = isTask ? onSaveTask(task, reason.trim()) : onSaveMilestone(milestone, reason.trim());
    if (!saved) setError("failed");
  }

  return (
    <EditCard title={t(isTask ? "formTask" : "formMilestone")}>
      <div className="grid gap-3 md:grid-cols-2">
        <Field id={ids.name} label={t("fieldName")} required>
          <TextInput id={ids.name} value={task.name} onChange={(e) => set("name", e.target.value)} />
        </Field>
        <Field id={ids.phase} label={t("fieldPhase")} required>
          <Select
            id={ids.phase}
            data={phases.map(p => ({ value: p.id, label: `${p.wbs} ${p.name}` }))}
            value={task.phaseId}
            onChange={v => v && set("phaseId", v)}
            placeholder={t("choosePhase")}
          />
        </Field>
      </div>
      {isTask ? (
        <div className="grid gap-3 @lg:grid-cols-2 @min-[52rem]:grid-cols-4">
          <Field id={ids.who} label={t("fieldAssignee")}>
            <Select
              id={ids.who}
              data={[
                { value: UNASSIGNED, label: t("chooseAssignee") },
                ...plan.people.map(p => ({ value: p.id, label: p.name })),
              ]}
              value={task.assigneeId || UNASSIGNED}
              onChange={v => v && set("assigneeId", v === UNASSIGNED ? "" : v)}
            />
          </Field>
          <Field id={ids.start} label={t("fieldStart")} required>
            <DatePicker id={ids.start} value={task.start} onValueChange={value => set("start", value)} />
          </Field>
          <Field id={ids.end} label={t("fieldEnd")} required>
            <DatePicker id={ids.end} value={task.end} onValueChange={value => set("end", value)} />
          </Field>
          <Field id={ids.effort} label={t("fieldEffort")}>
            <TextInput
              id={ids.effort}
              type="number"
              min={0}
              value={task.effortDays}
              onChange={(e) => set("effortDays", Math.max(0, Number(e.target.value) || 0))}
              classNames={{ input: "tabular-nums" }}
            />
          </Field>
        </div>
      ) : (
        <Field id={ids.end} label={t("fieldTarget")} required>
          <DatePicker id={ids.end} value={task.end} onValueChange={value => set("end", value)} className="max-w-60" />
        </Field>
      )}
      {baselined && (
        <Field id={ids.reason} label={t("fieldReason")} required>
          <Textarea id={ids.reason} rows={2} value={reason} onChange={(e) => setReason(e.target.value)} error={error === "reason"} />
        </Field>
      )}
      <ErrorLine text={error && (error === "failed" ? t("failed") : t(`error.${error}`))} />
      <div className="flex flex-wrap gap-2">
        <Button onClick={save}>{t("save")}</Button>
        <Button variant="subtle" color="gray" onClick={onCancel}>
          {t("cancel")}
        </Button>
      </div>
    </EditCard>
  );
}

interface BaselineCardProps {
  plan: ProjectPlan;
  onConfirm: (note: string) => boolean;
}

export function BaselineCard({ plan, onConfirm }: BaselineCardProps) {
  const t = useTranslations("projects.plan.edit");
  const locale = useLocale();
  const id = useId();
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const rebase = plan.status === "REBASELINING";

  const blockText = (b: BaselineBlock) =>
    b.kind === "noAssignee"
      ? t("block.noAssignee", { count: b.count })
      : b.kind === "pastEnd"
        ? t("block.pastEnd", { days: b.days, tolerance: b.tolerance, date: formatDate(b.approvedEnd, locale) })
        : t(`block.${b.kind}`);

  function confirm() {
    const block = baselineBlock(plan, note);
    if (block) return setError(blockText(block));
    if (!onConfirm(note)) setError(t("failed"));
  }

  return (
    <EditCard title={t("baselineTitle")}>
      <Field id={id} label={t(rebase ? "reasonLabel" : "noteLabel")} required>
        <Textarea id={id} rows={2} value={note} onChange={(e) => setNote(e.target.value)} />
      </Field>
      <ErrorLine text={error} />
      <div>
        <Button onClick={confirm}>{t(rebase ? "confirmNewBaseline" : "confirmBaseline")}</Button>
      </div>
    </EditCard>
  );
}

function EditCard({ title, children }: { title: string; children: ReactNode }) {
  return <Section title={title} className="[&_.mantine-Button-root]:min-h-control">{children}</Section>;
}

function ErrorLine({ text }: { text: string | null }) {
  return text ? (
    <p role="alert" className="text-body text-danger">
      {text}
    </p>
  ) : null;
}

function Field({ id, label, required = false, hint, children }: { id: string; label: string; required?: boolean; hint?: string; children: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <label htmlFor={id} className="text-body font-medium">
        {label}
        {required && <span className="text-danger"> *</span>}
        {hint && <span className="ml-1 font-normal text-ink-secondary">{hint}</span>}
      </label>
      {children}
    </div>
  );
}
