"use client";

import type { ReactNode } from "react";
import { useLocale, useTranslations } from "@/classic/i18n";
import { PageHeader } from "@/classic/components/shared/display/page-header";
import { StatusBadge } from "@/classic/components/shared/display/status-badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/classic/components/ui/select";
import { formatMonthYear } from "@/lib/formatters";
import type { ProjectSummary } from "@/features/projects/model";
import { ragTone } from "@/features/projects/tones";

interface ProjectHeaderProps {
  title: string;
  projects: ProjectSummary[];
  selected: ProjectSummary;
  onSelect: (code: string) => void;
  actions?: ReactNode;
  details?: ReactNode;
  method?: string;
}

// Title, project facts and the project picker used on every single-project screen.
export function ProjectHeader({ title, projects, selected, onSelect, actions, details, method }: ProjectHeaderProps) {
  const t = useTranslations("projects");
  const locale = useLocale();
  const dates =
    selected.start && selected.end
      ? `${formatMonthYear(selected.start, locale)} – ${formatMonthYear(selected.end, locale)}`
      : t("overview.datesNotSet");
  const stage = selected.lifecycle === "IN_DELIVERY" ? t(`phase.${selected.phase}`) : t(`lifecycle.${selected.lifecycle}`);

  const picker = (
    <Select value={selected.code} onValueChange={onSelect}>
      <SelectTrigger className={details ? "w-full min-w-0 bg-card data-[size=default]:h-auto min-h-control @lg:w-96 [&_[data-slot=select-value]]:whitespace-normal [&_[data-slot=select-value]]:text-left" : "h-control w-72"} aria-label={t("selector.label")}>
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
  );
  const facts = (
    <div className="flex flex-wrap items-center gap-2 text-body text-ink-secondary">
      <span>{selected.portfolio}</span>
      <span aria-hidden>·</span>
      <span>{dates}</span>
      <span aria-hidden>·</span>
      <span>{stage}</span>
      <StatusBadge
        label={t("selector.health", { rag: selected.health ? t(`rag.${selected.health}`) : t("rag.NONE") })}
        tone={selected.health ? ragTone[selected.health] : "neutral"}
      />
    </div>
  );

  if (details) {
    return (
      <div className="flex min-w-0 flex-col gap-3">
        <h1 className="sr-only">{title}</h1>
        <div className="flex flex-wrap items-center justify-between gap-3">
          {picker}
          {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
        </div>
        <section aria-label={selected.name} className="flex flex-col gap-2 rounded-lg border bg-card px-4 py-3 text-sm">
          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
            {facts}
            {method && <span className="font-medium">{method}</span>}
          </div>
          <div className="wrap-anywhere text-ink-secondary">{details}</div>
        </section>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <PageHeader
        title={title}
        description={`${selected.code} · ${selected.name}`}
        actions={<>{picker}{actions}</>}
      />
      {facts}
    </div>
  );
}
