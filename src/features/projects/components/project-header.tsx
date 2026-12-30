"use client";

import type { ReactNode } from "react";
import { useLocale, useTranslations } from "next-intl";
import { StatusBadge } from "@/components/shared/display/status-badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { formatMonthYear } from "@/lib/formatters";
import type { ProjectSummary } from "../model";
import { ragTone } from "../tones";

export interface ProjectFact {
  label: string;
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
    { label: t("overview.colPhase"), value: stage },
    {
      label: t("overview.colHealth"),
      value: <StatusBadge label={t(`rag.${selected.health ?? "NONE"}`)} tone={selected.health ? ragTone[selected.health] : "neutral"} />,
    },
    { label: t("plan.colPeriod"), value: dates },
    ...facts,
  ];

  return (
    <div className="flex min-w-0 flex-col gap-3">
      <h1 className="sr-only">{title}</h1>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Select value={selected.code} onValueChange={onSelect}>
          <SelectTrigger className="w-full min-w-0 bg-card font-semibold data-[size=default]:h-control @lg:w-96" aria-label={t("selector.label")}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent className="max-w-[calc(100vw-2rem)]">
            {projects.map((p) => (
              <SelectItem key={p.code} value={p.code}>
                {p.code} · {p.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </div>
      <dl className="flex flex-wrap gap-x-6 gap-y-1 text-sm">
        {shown.map(({ label, value }) => (
          <div key={label} className="flex min-w-0 items-center gap-2 whitespace-nowrap">
            <dt className="text-muted-foreground">{label}</dt>
            <dd className="font-medium">{value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
