"use client";

import { useId, useState, type ReactNode } from "react";
import { useLocale, useTranslations } from "@/classic/i18n";
import { History } from "lucide-react";
import { Button } from "@/classic/components/ui/button";
import { DatePicker } from "@/classic/components/shared/forms/date-picker";
import { Input } from "@/classic/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/classic/components/ui/select";
import { Textarea } from "@/classic/components/ui/textarea";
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
} from "@/features/projects/plan-edits";
import type { DeliveryMethod, ProjectPlan } from "@/features/projects/plan-model";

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
    <EditCard title={t("edit.setupTitle")} hint={t("edit.setupHint")}>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field id={ids.method} label={t("edit.fieldMethod")} required>
          <Select value={method} onValueChange={(v) => setMethod(v as DeliveryMethod)}>
            <SelectTrigger id={ids.method} className="min-w-0 w-full data-[size=default]:h-control" aria-invalid={!!error && !method}>
              <SelectValue placeholder={t("edit.chooseMethod")} />
            </SelectTrigger>
            <SelectContent className="max-w-[calc(100vw-2rem)]">
              {METHODS.map((m) => (
                <SelectItem key={m} value={m}>
                  {t(`method.${m}`)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <Field id={ids.source} label={t("edit.fieldSource")}>
          <Select value={source} onValueChange={(v) => setSource(v as PlanSource)}>
            <SelectTrigger id={ids.source} className="min-w-0 w-full data-[size=default]:h-control">
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="max-w-[calc(100vw-2rem)]">
              {SOURCES.map((s) => (
                <SelectItem key={s} value={s}>
                  {t(`edit.source.${s}`)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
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
    <EditCard title={t(isTask ? "formTask" : "formMilestone")} showDemoNote={false}>
      <div className="grid gap-3 md:grid-cols-2">
        <Field id={ids.name} label={t("fieldName")} required>
          <Input id={ids.name} value={task.name} onChange={(e) => set("name", e.target.value)} className="h-control" />
        </Field>
        <Field id={ids.phase} label={t("fieldPhase")} required>
          <Select value={task.phaseId} onValueChange={(v) => set("phaseId", v)}>
            <SelectTrigger id={ids.phase} className="min-w-0 w-full data-[size=default]:h-control">
              <SelectValue placeholder={t("choosePhase")} />
            </SelectTrigger>
            <SelectContent className="max-w-[calc(100vw-2rem)]">
              {phases.map((p) => (
                <SelectItem key={p.id} value={p.id}>
                  {p.wbs} {p.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
      </div>
      {isTask ? (
        <div className="grid gap-3 @lg:grid-cols-2 @min-[52rem]:grid-cols-4">
          <Field id={ids.who} label={t("fieldAssignee")}>
            <Select value={task.assigneeId || UNASSIGNED} onValueChange={(v) => set("assigneeId", v === UNASSIGNED ? "" : v)}>
              <SelectTrigger id={ids.who} className="min-w-0 w-full data-[size=default]:h-control">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="max-w-[calc(100vw-2rem)]">
                <SelectItem value={UNASSIGNED}>{t("chooseAssignee")}</SelectItem>
                {plan.people.map((p) => (
                  <SelectItem key={p.id} value={p.id}>
                    {p.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <Field id={ids.start} label={t("fieldStart")} required>
            <DatePicker id={ids.start} value={task.start} onValueChange={value => set("start", value)} />
          </Field>
          <Field id={ids.end} label={t("fieldEnd")} required>
            <DatePicker id={ids.end} value={task.end} onValueChange={value => set("end", value)} />
          </Field>
          <Field id={ids.effort} label={t("fieldEffort")}>
            <Input
              id={ids.effort}
              type="number"
              min={0}
              value={task.effortDays}
              onChange={(e) => set("effortDays", Math.max(0, Number(e.target.value) || 0))}
              className="h-control tabular-nums"
            />
          </Field>
        </div>
      ) : (
        <Field id={ids.end} label={t("fieldTarget")} required>
          <DatePicker id={ids.end} value={task.end} onValueChange={value => set("end", value)} className="max-w-60" />
        </Field>
      )}
      {baselined && (
        <Field id={ids.reason} label={t("fieldReason")} required hint={t("reasonHint")}>
          <Textarea id={ids.reason} rows={2} value={reason} onChange={(e) => setReason(e.target.value)} aria-invalid={error === "reason"} />
        </Field>
      )}
      <ErrorLine text={error && (error === "failed" ? t("failed") : t(`error.${error}`))} />
      <div className="flex flex-wrap gap-2">
        <Button onClick={save}>{t("save")}</Button>
        <Button variant="ghost" onClick={onCancel}>
          {t("cancel")}
        </Button>
      </div>
    </EditCard>
  );
}

interface BaselineCardProps {
  plan: ProjectPlan;
  onConfirm: (note: string) => boolean;
  onRebaseline: () => boolean;
}

export function BaselineCard({ plan, onConfirm, onRebaseline }: BaselineCardProps) {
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

  if (plan.status === "BASELINED") {
    return (
      <section className="flex flex-wrap items-center justify-between gap-3 rounded-lg border bg-card px-4 py-3">
        <div className="flex min-w-0 flex-1 basis-72 items-start gap-3">
          <History className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
          <div>
            <h2 className="text-body font-semibold">{t("baselinedHint")}</h2>
            <p className="mt-1 text-caption text-muted-foreground">{t("demoNote")}</p>
            <ErrorLine text={error} />
          </div>
        </div>
        <Button className="h-9 bg-card" variant="outline" onClick={() => !onRebaseline() && setError(t("failed"))}>
          {t("startRebaseline")}
        </Button>
      </section>
    );
  }

  return (
    <EditCard title={t("baselineTitle")} hint={t(rebase ? "baselineRebaseHint" : "baselineDraftHint")}>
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

function EditCard({ title, hint, children, showDemoNote = true }: { title: string; hint?: string; children: ReactNode; showDemoNote?: boolean }) {
  const t = useTranslations("projects.plan.edit");
  return (
    <section className="flex min-w-0 flex-col gap-4 rounded-lg border bg-card p-4 xl:p-6 [&_button[data-slot=button]]:min-h-9">
      <div>
        <h2 className="text-card-title font-semibold">{title}</h2>
        {hint && <p className="text-caption text-ink-secondary">{hint}</p>}
      </div>
      {children}
      {showDemoNote && <p className="text-caption text-muted-foreground">{t("demoNote")}</p>}
    </section>
  );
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
