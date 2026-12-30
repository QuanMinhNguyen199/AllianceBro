"use client";

import type { ReactNode } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Select } from "@mantine/core";
import { RecordHeader, type Fact } from "@/components/shared/display/record-header";
import { HealthBadge } from "@/components/shared/display/health-badge";
import { formatMonthYear } from "@/lib/formatters";
import type { ProjectSummary } from "../model";

interface ProjectHeaderProps {
  title: string;
  projects: ProjectSummary[];
  selected: ProjectSummary;
  onSelect: (code: string) => void;
  actions?: ReactNode;
  // Facts that only this screen needs, after the ones every project screen shows.
  facts?: Fact[];
}

// The project picker, its actions and the facts about the project, used on every single-project screen.
export function ProjectHeader({ title, projects, selected, onSelect, actions, facts = [] }: ProjectHeaderProps) {
  const t = useTranslations("projects");
  const locale = useLocale();
  const dates =
    selected.start && selected.end
      ? `${formatMonthYear(selected.start, locale)} – ${formatMonthYear(selected.end, locale)}`
      : t("overview.datesNotSet");
  const stage = selected.lifecycle === "IN_DELIVERY" ? t(`phase.${selected.phase}`) : t(`lifecycle.${selected.lifecycle}`);
  const shown: Fact[] = [
    {
      label: t("overview.colHealth"),
      value: <HealthBadge health={selected.health} />,
    },
    { label: t("overview.colPhase"), value: stage },
    { label: t("plan.colPeriod"), value: dates },
    ...facts,
  ];

  return (
    <>
      <h1 className="sr-only">{title}</h1>
      <RecordHeader
        title={
          <Select
            aria-label={t("selector.label")}
            className="@lg:w-96"
            classNames={{ input: "font-semibold" }}
            data={projects.map(p => ({ value: p.code, label: `${p.code} · ${p.name}` }))}
            value={selected.code}
            onChange={next => next && onSelect(next)}
          />
        }
        actions={actions}
        facts={shown}
      />
    </>
  );
}
