"use client";

import type { ReactNode } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Select } from "@mantine/core";
import { CalendarDays } from "lucide-react";
import { HealthBadge } from "@/components/shared/display/health-badge";
import { formatMonthYear } from "@/lib/formatters";
import type { ProjectSummary } from "../model";

export interface ProjectFact {
  label: string;
  // Replaces the words on screen; the label is still read out.
  icon?: ReactNode;
  value: ReactNode;
}

interface ProjectHeaderProps {
  title: string;
  projects: ProjectSummary[];
  selected: ProjectSummary;
  onSelect: (code: string) => void;
  actions?: ReactNode;
  // Facts that only this screen needs, after the ones every project screen shows.
  facts?: ProjectFact[];
}

// The project picker, its actions and one line of facts, used on every single-project screen.
export function ProjectHeader({ title, projects, selected, onSelect, actions, facts = [] }: ProjectHeaderProps) {
  const t = useTranslations("projects");
  const locale = useLocale();
  const dates =
    selected.start && selected.end
      ? `${formatMonthYear(selected.start, locale)} – ${formatMonthYear(selected.end, locale)}`
      : t("overview.datesNotSet");
  const stage = selected.lifecycle === "IN_DELIVERY" ? t(`phase.${selected.phase}`) : t(`lifecycle.${selected.lifecycle}`);
  const shown: ProjectFact[] = [
    {
      label: t("overview.colHealth"),
      value: <HealthBadge health={selected.health} />,
    },
    { label: t("overview.colPhase"), value: stage },
    { label: t("plan.colPeriod"), icon: <CalendarDays aria-hidden className="size-4" />, value: dates },
    ...facts,
  ];

  return (
    <div className="flex min-w-0 flex-col gap-3">
      <h1 className="sr-only">{title}</h1>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Select
          aria-label={t("selector.label")}
          className="@lg:w-96"
          classNames={{ input: "font-semibold" }}
          data={projects.map(p => ({ value: p.code, label: `${p.code} · ${p.name}` }))}
          value={selected.code}
          onChange={next => next && onSelect(next)}
        />
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </div>
      <dl className="flex flex-wrap gap-x-6 gap-y-1 text-sm">
        {shown.map(({ label, icon, value }) => (
          <div key={label} className="relative flex min-w-0 items-center gap-2 whitespace-nowrap">
            <dt className="text-muted-foreground">{icon}<span className={icon ? "sr-only" : undefined}>{label}</span></dt>
            <dd className="font-medium">{value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
