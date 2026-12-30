"use client";

import { useId, useState, type ReactNode } from "react";
import Link from "next/link";
import { ArrowLeft, Rocket } from "lucide-react";
import { useLocale, useTranslations } from "@/classic/i18n";
import { PageHeader } from "@/classic/components/shared/display/page-header";
import { EmptyState } from "@/classic/components/shared/feedback/empty-state";
import { Button } from "@/classic/components/ui/button";
import { DatePicker } from "@/classic/components/shared/forms/date-picker";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/classic/components/ui/select";
import { Textarea } from "@/classic/components/ui/textarea";
import { EMPTY_VALUE, formatDate, formatMoney } from "@/lib/formatters";
import { cn } from "@/lib/utils";
import { validateKickoff, type KickoffCandidate, type KickoffError, type KickoffForm, type KickoffQueue } from "@/features/projects/lifecycle-model";

interface KickoffScreenProps {
  data: KickoffQueue;
  selectedId: string | null;
  onSelect: (projectId: string) => void;
  // undefined for read-only users; returns false when nothing was saved
  onStart?: (candidate: KickoffCandidate, form: KickoffForm) => boolean;
  // confirmation after a start, already translated
  notice: string | null;
}

export function KickoffScreen({ data, selectedId, onSelect, onStart, notice }: KickoffScreenProps) {
  const t = useTranslations("projects.kickoff");
  const locale = useLocale();
  const waiting = [...data.waiting].sort((a, b) => (a.plannedStart ?? "9999").localeCompare(b.plannedStart ?? "9999"));
  const selected = waiting.find((w) => w.projectId === selectedId) ?? null;
  const managerName = (id: string | null) => data.managers.find((m) => m.id === id)?.name ?? null;

  return (
    <div className="flex flex-col gap-6">
      <div>
        <Button asChild variant="ghost" size="sm">
          <Link href="/projects">
            <ArrowLeft aria-hidden />
            {t("back")}
          </Link>
        </Button>
      </div>
      <PageHeader title={t("title")} description={t("subtitle")} />

      {notice && (
        <p role="status" className="rounded-lg border border-success-border bg-success-subtle px-4 py-3 text-body text-success">
          {notice}
        </p>
      )}

      <Card title={t("waitingTitle")} hint={t("waitingHint")}>
        {waiting.length === 0 ? (
          <EmptyState description={t("waitingEmpty")} />
        ) : (
          <ul className="flex flex-col divide-y divide-border rounded-lg border border-border">
            {waiting.map((w) => {
              const isSelected = w.projectId === selected?.projectId;
              return (
                <li key={w.projectId} className={cn("flex flex-wrap items-center justify-between gap-3 px-4 py-3", isSelected && "bg-selected")}>
                  <div className="min-w-0">
                    <p className="font-medium">
                      {w.code} {w.name}
                    </p>
                    <p className="text-caption text-ink-secondary">
                      {w.plannedStart ? t("startsOn", { date: formatDate(w.plannedStart, locale) }) : t("startNotSet")} ·{" "}
                      {t("managerLine", { name: managerName(w.projectManagerId) ?? t("notAssigned") })}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-medium tabular-nums">{formatMoney(w.allocatedBudget, "EUR", locale)}</span>
                    <Button variant={isSelected ? "outline" : "ghost"} size="sm" aria-pressed={isSelected} onClick={() => onSelect(w.projectId)}>
                      {t(isSelected ? "selected" : "open")}
                    </Button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </Card>

      {selected && <KickoffFormCard key={selected.projectId} candidate={selected} managers={data.managers} onStart={onStart} />}

      <Card title={t("startedTitle")}>
        {data.started.length === 0 ? (
          <EmptyState description={t("startedEmpty")} />
        ) : (
          <ul className="flex flex-col divide-y divide-border text-body">
            {data.started.map((s) => (
              <li key={s.projectId} className="py-2">
                {t("startedLine", { code: s.code, name: s.name, date: formatDate(s.startedOn, locale), manager: s.projectManager ?? EMPTY_VALUE })}
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}

function KickoffFormCard({ candidate: c, managers, onStart }: { candidate: KickoffCandidate; managers: KickoffQueue["managers"]; onStart?: KickoffScreenProps["onStart"] }) {
  const t = useTranslations("projects.kickoff");
  const locale = useLocale();
  const ids = { manager: useId(), start: useId(), end: useId(), objectives: useId(), scope: useId(), deliverables: useId() };
  // Defaults like Canvas: today and six months later when the Business Case has no dates.
  const [form, setForm] = useState<KickoffForm>(() => {
    const now = Date.now();
    const day = (offset: number) => new Date(now + offset * 86_400_000).toISOString().slice(0, 10);
    return {
      managerId: c.projectManagerId ?? "",
      start: c.plannedStart ?? day(0),
      end: c.plannedEnd ?? day(182),
      objectives: "",
      scope: "",
      deliverables: "",
    };
  });
  const [error, setError] = useState<KickoffError | "failed" | null>(null);
  const set = <K extends keyof KickoffForm>(key: K, value: KickoffForm[K]) => setForm((f) => ({ ...f, [key]: value }));

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!onStart) return;
    const invalid = validateKickoff(form);
    if (invalid) return setError(invalid);
    if (!onStart(c, form)) setError("failed");
  }

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-4 rounded-lg border border-border bg-card p-4">
      <h2 className="text-card-title font-semibold">{t("formTitle", { code: c.code, name: c.name })}</h2>
      <div className="grid gap-3 sm:grid-cols-3">
        <Tile label={t("tileBudget")} value={formatMoney(c.allocatedBudget, "EUR", locale)} className="border-info-border bg-info-subtle text-info" />
        <Tile label={t("tileCostCenter")} value={c.costCenter ?? EMPTY_VALUE} className="border-warning-border bg-warning-subtle text-warning" />
        <Tile label={t("tileLines")} value={t("linesValue", { count: c.costLines })} className="border-review-border bg-review-subtle text-review" />
      </div>
      <p className="text-caption text-ink-secondary">{t("readOnlyNote", { businessCase: c.businessCase })}</p>

      <div className="grid gap-3 md:grid-cols-3">
        <Field id={ids.manager} label={t("manager")} required>
          <Select value={form.managerId || undefined} onValueChange={(v) => set("managerId", v)} disabled={!onStart}>
            <SelectTrigger id={ids.manager} className="h-control w-full" aria-invalid={error === "chooseManager"}>
              <SelectValue placeholder={t("chooseManager")} />
            </SelectTrigger>
            <SelectContent>
              {[...managers]
                .sort((a, b) => a.name.localeCompare(b.name))
                .map((m) => (
                  <SelectItem key={m.id} value={m.id}>
                    {m.name}
                  </SelectItem>
                ))}
            </SelectContent>
          </Select>
        </Field>
        <Field id={ids.start} label={t("start")} required>
          <DatePicker id={ids.start} value={form.start} onValueChange={value => set("start", value)} disabled={!onStart} aria-invalid={error === "endAfterStart"} />
        </Field>
        <Field id={ids.end} label={t("end")} required>
          <DatePicker id={ids.end} value={form.end} onValueChange={value => set("end", value)} disabled={!onStart} aria-invalid={error === "endAfterStart"} />
        </Field>
      </div>
      <Field id={ids.objectives} label={t("objectives")} required>
        <Textarea id={ids.objectives} rows={3} value={form.objectives} onChange={(e) => set("objectives", e.target.value)} placeholder={t("objectivesPlaceholder")} disabled={!onStart} />
      </Field>
      <Field id={ids.scope} label={t("scope")} required>
        <Textarea id={ids.scope} rows={3} value={form.scope} onChange={(e) => set("scope", e.target.value)} placeholder={t("scopePlaceholder")} disabled={!onStart} />
      </Field>
      <Field id={ids.deliverables} label={t("deliverables")} required>
        <Textarea id={ids.deliverables} rows={3} value={form.deliverables} onChange={(e) => set("deliverables", e.target.value)} placeholder={t("deliverablesPlaceholder")} disabled={!onStart} />
      </Field>

      {error && (
        <p role="alert" className="text-body text-danger">
          {error === "failed" ? t("failed") : t(`error.${error}`)}
        </p>
      )}
      {!onStart && <p className="text-body text-ink-secondary">{t("noPermission")}</p>}
      <div>
        <Button type="submit" disabled={!onStart}>
          <Rocket aria-hidden />
          {t("submit")}
        </Button>
      </div>
      {onStart && <p className="text-caption text-muted-foreground">{t("demoNote")}</p>}
    </form>
  );
}

function Tile({ label, value, className }: { label: string; value: string; className: string }) {
  return (
    <div className={cn("flex flex-col gap-1 rounded-lg border p-3", className)}>
      <span className="text-caption font-medium">{label}</span>
      <span className="text-card-title font-semibold tabular-nums">{value}</span>
    </div>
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

function Card({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3 rounded-lg border border-border bg-card p-4">
      <div>
        <h2 className="text-card-title font-semibold">{title}</h2>
        {hint && <p className="text-caption text-ink-secondary">{hint}</p>}
      </div>
      {children}
    </section>
  );
}
