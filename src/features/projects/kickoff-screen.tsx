"use client";

import { useId, useState, type ReactNode } from "react";
import Link from "next/link";
import { Button, Select, Textarea } from "@mantine/core";
import { ArrowLeft, Rocket } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { RowOpener } from "@/components/shared/data-table/row-actions";
import { PageHeader } from "@/components/shared/display/page-header";
import { EmptyState } from "@/components/shared/feedback/empty-state";
import { DatePicker } from "@/components/shared/forms/date-picker";
import { EMPTY_VALUE, formatDate, formatMoney } from "@/lib/formatters";
import { cn } from "@/lib/utils";
import { validateKickoff, type KickoffCandidate, type KickoffError, type KickoffForm, type KickoffQueue } from "./lifecycle-model";
import { Section } from "@/components/shared/display/section";
import { StatCard, StatStrip } from "@/components/shared/display/stat-card";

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
        <Button component={Link} href="/projects" variant="subtle" color="gray" size="xs" leftSection={<ArrowLeft aria-hidden />}>
          {t("back")}
        </Button>
      </div>
      <PageHeader title={t("title")} />

      {notice && (
        <p role="status" className="rounded-lg border border-success-border bg-success-subtle px-4 py-3 text-body text-success">
          {notice}
        </p>
      )}

      <Section title={t("waitingTitle")}>
        {waiting.length === 0 ? (
          <EmptyState title={t("waitingEmpty")} />
        ) : (
          <ul className="flex flex-col divide-y divide-border rounded-lg border border-border">
            {waiting.map((w) => {
              const isSelected = w.projectId === selected?.projectId;
              return (
                <li key={w.projectId} data-card className={cn("flex flex-wrap items-center justify-between gap-3 px-4 py-3", isSelected && "bg-selected")}>
                  <div className="min-w-48 flex-1"><RowOpener aria-pressed={isSelected} onClick={() => onSelect(w.projectId)}>{w.code + " · " + w.name}</RowOpener></div>
                  <span className="w-40 whitespace-nowrap">{managerName(w.projectManagerId) ?? t("notAssigned")}</span>
                  <span className="w-24 whitespace-nowrap tabular-nums">{w.plannedStart ? formatDate(w.plannedStart, locale) : t("startNotSet")}</span>
                  <span className="w-28 text-right max-sm:text-left font-medium whitespace-nowrap tabular-nums">{formatMoney(w.allocatedBudget, "EUR", locale)}</span>
                </li>
              );
            })}
          </ul>
        )}
      </Section>

      {selected && <KickoffFormCard key={selected.projectId} candidate={selected} managers={data.managers} onStart={onStart} />}

      <Section title={t("startedTitle")}>
        {data.started.length === 0 ? (
          <EmptyState title={t("startedEmpty")} />
        ) : (
          <ul className="flex flex-col divide-y divide-border text-body">
            {data.started.map((s) => (
              <li key={s.projectId} className="py-2">
                {t("startedLine", { code: s.code, name: s.name, date: formatDate(s.startedOn, locale), manager: s.projectManager ?? EMPTY_VALUE })}
              </li>
            ))}
          </ul>
        )}
      </Section>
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
      <StatStrip>
        <StatCard label={t("tileBudget")} value={formatMoney(c.allocatedBudget, "EUR", locale)} />
        <StatCard label={t("tileCostCenter")} value={c.costCenter ?? EMPTY_VALUE} />
        <StatCard label={t("tileLines")} value={String(c.costLines)} />
      </StatStrip>

      <div className="grid gap-3 md:grid-cols-3">
        <Field id={ids.manager} label={t("manager")} required>
          <Select
            id={ids.manager}
            data={[...managers]
                .sort((a, b) => a.name.localeCompare(b.name))
                .map(m => ({ value: m.id, label: m.name }))}
            value={form.managerId || null}
            onChange={v => v && set("managerId", v)}
            disabled={!onStart}
            error={error === "chooseManager"}
            placeholder={t("chooseManager")}
          />
        </Field>
        <Field id={ids.start} label={t("start")} required>
          <DatePicker id={ids.start} value={form.start} onValueChange={value => set("start", value)} disabled={!onStart} aria-invalid={error === "endAfterStart"} />
        </Field>
        <Field id={ids.end} label={t("end")} required>
          <DatePicker id={ids.end} value={form.end} onValueChange={value => set("end", value)} disabled={!onStart} aria-invalid={error === "endAfterStart"} />
        </Field>
      </div>
      <Field id={ids.objectives} label={t("objectives")} required>
        <Textarea
          id={ids.objectives}
          rows={3}
          value={form.objectives}
          onChange={(e) => set("objectives", e.target.value)}
          placeholder={t("objectivesPlaceholder")}
          disabled={!onStart}
        />
      </Field>
      <Field id={ids.scope} label={t("scope")} required>
        <Textarea
          id={ids.scope}
          rows={3}
          value={form.scope}
          onChange={(e) => set("scope", e.target.value)}
          placeholder={t("scopePlaceholder")}
          disabled={!onStart}
        />
      </Field>
      <Field id={ids.deliverables} label={t("deliverables")} required>
        <Textarea
          id={ids.deliverables}
          rows={3}
          value={form.deliverables}
          onChange={(e) => set("deliverables", e.target.value)}
          placeholder={t("deliverablesPlaceholder")}
          disabled={!onStart}
        />
      </Field>

      {error && (
        <p role="alert" className="text-body text-danger">
          {error === "failed" ? t("failed") : t(`error.${error}`)}
        </p>
      )}
      {!onStart && <p className="text-body text-ink-secondary">{t("noPermission")}</p>}
      <div>
        <Button type="submit" disabled={!onStart} leftSection={<Rocket aria-hidden />}>
          {t("submit")}
        </Button>
      </div>
    </form>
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
