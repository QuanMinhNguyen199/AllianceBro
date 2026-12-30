"use client";

import { useLocale, useTranslations } from "@/classic/i18n";
import { formatDate, formatPercent } from "@/lib/formatters";
import { cn } from "@/lib/utils";
import { barSpan, markerPosition, timelineMonths } from "@/features/projects/gantt-layout";
import type { MilestoneStatus } from "@/features/projects/model";
import type { PlanMilestone, TaskStatus, WbsRow } from "@/features/projects/plan-model";

// Month-based Gantt drawn with HTML/CSS: one row per phase, milestones as diamonds, a Today line.

const BAR: Record<TaskStatus, { light: string; dark: string }> = {
  DONE: { light: "bg-success", dark: "bg-success" },
  IN_PROGRESS: { light: "bg-primary/20", dark: "bg-primary" },
  BLOCKED: { light: "bg-danger/30", dark: "bg-danger" },
  NOT_STARTED: { light: "bg-muted-foreground/30", dark: "bg-muted-foreground/30" },
};

const DIAMOND: Record<MilestoneStatus, string> = {
  ACHIEVED: "border-success bg-success",
  AT_RISK: "border-warning bg-warning",
  MISSED: "border-danger bg-danger",
  OVERDUE: "border-danger bg-danger",
  PLANNED: "border-primary bg-card",
};

interface PlanGanttProps {
  start: string;
  end: string;
  today: string;
  phases: WbsRow[];
  milestones: PlanMilestone[];
}

export function PlanGantt({ start, end, today, phases, milestones }: PlanGanttProps) {
  const t = useTranslations("projects");
  const locale = useLocale();
  const months = timelineMonths(start, end);
  const monthName = new Intl.DateTimeFormat(locale, { month: "short", timeZone: "UTC" });
  const labelClass = "sticky left-0 z-10 flex min-h-11 w-32 shrink-0 items-center gap-2 self-stretch border-r bg-card px-2 text-sm wrap-anywhere @lg:w-52 @lg:px-3";
  const trackStyle = { minWidth: `${months.length * 2.75}rem` };
  const todayX = markerPosition(start, end, today);

  return (
    <div className="flex min-w-0 flex-col gap-3">
      <div className="overflow-x-auto rounded-lg border" tabIndex={0} role="region" aria-label={t("plan.tabTimeline")}>
        <div className="w-max min-w-full">
          <div className="flex items-center border-b bg-accent text-caption font-medium text-accent-foreground">
            <span className={cn(labelClass, "bg-accent font-semibold")}>{t("plan.phaseColumn")}</span>
            <div className="flex flex-1" style={trackStyle}>
              {months.map((m, index) => {
                const date = new Date(m);
                const label = locale === "vi" ? `T${date.getUTCMonth() + 1}` : monthName.format(date);
                return (
                  <span key={m} className="flex flex-1 flex-col items-center justify-center border-l border-primary/10 py-1 first:border-0" title={m.slice(0, 7)}>
                    {label}
                    <span className="h-4 text-xs text-ink-secondary">{index === 0 || date.getUTCMonth() === 0 ? date.getUTCFullYear() : null}</span>
                  </span>
                );
              })}
            </div>
          </div>

          {phases.map((p) => {
            const span = barSpan(start, end, p.plannedStart, p.plannedEnd);
            const tone = BAR[p.status];
            const status = t(`taskStatus.${p.status}`);
            const label = p.status === "DONE" ? "✓" : p.status === "IN_PROGRESS" ? formatPercent(p.progress, "ratio", locale, 0) : p.status === "BLOCKED" ? "!" : "";
            return (
              <div key={p.id} className="flex items-center border-b border-border/70">
                <span className={cn(labelClass, "py-2")}>
                  <span className="shrink-0 text-caption whitespace-nowrap tabular-nums text-ink-secondary">{p.wbs}</span>
                  {p.name}
                </span>
                <Track months={months} todayX={todayX}>
                  <div
                    className={cn("absolute top-1/2 flex h-5 -translate-y-1/2 items-center overflow-hidden rounded", tone.light)}
                    style={{ left: `${Math.min(span.left, 100 - span.width)}%`, width: `${span.width}%` }}
                    title={`${p.name} · ${formatDate(p.plannedStart, locale)} – ${formatDate(p.plannedEnd, locale)} · ${status} · ${formatPercent(p.progress, "ratio", locale, 0)}`}
                  >
                    {(p.status === "IN_PROGRESS" || p.status === "BLOCKED") && (
                      <div className={cn("absolute inset-y-0 left-0", tone.dark)} style={{ width: `${p.progress * 100}%` }} />
                    )}
                    <span className="relative px-1.5 text-caption font-semibold whitespace-nowrap text-primary-foreground">
                      {p.status === "IN_PROGRESS" || p.status === "BLOCKED" ? (
                        <span className={cn("rounded-sm px-1", tone.dark)}>{label}</span>
                      ) : label}
                      <span className="sr-only">{status}</span>
                    </span>
                  </div>
                </Track>
              </div>
            );
          })}

          <div className="flex items-center">
            <span className={cn(labelClass, "font-medium")}>{t("plan.milestonesRow")}</span>
            <Track months={months} todayX={todayX}>
              {milestones.map((m) => {
                const x = markerPosition(start, end, m.targetDate);
                return x === null ? null : (
                  <span
                    key={m.id}
                    className={cn("absolute top-1/2 size-3 -translate-y-1/2 -translate-x-1/2 rotate-45 border-2", DIAMOND[m.status])}
                    style={{ left: `clamp(9px, ${x}%, 100% - 9px)` }}
                    title={`${m.name}: ${formatDate(m.targetDate, locale)} · ${t(`milestoneStatus.${m.status}`)}`}
                  />
                );
              })}
            </Track>
          </div>
        </div>
      </div>

      <ul className="flex flex-wrap gap-x-4 gap-y-1 text-caption text-ink-secondary">
        <Legend className="bg-success">{t("taskStatus.DONE")}</Legend>
        <Legend className="bg-primary">{t("plan.legendProgress")}</Legend>
        <Legend className="bg-danger">{t("taskStatus.BLOCKED")}</Legend>
        <Legend className="bg-muted-foreground/30">{t("taskStatus.NOT_STARTED")}</Legend>
        <li className="inline-flex items-center gap-1.5">
          <span className="h-3 border-l-2 border-danger" aria-hidden />
          {t("plan.today")}
        </li>
        <li>{t("plan.legendMilestone")}</li>
      </ul>
    </div>
  );
}

function Legend({ className, children }: { className: string; children: React.ReactNode }) {
  return (
    <li className="inline-flex items-center gap-1.5">
      <span className={cn("size-2.5 rounded-sm", className)} aria-hidden />
      {children}
    </li>
  );
}

function Track({ months, todayX, children }: { months: string[]; todayX: number | null; children: React.ReactNode }) {
  return (
    <div className="relative flex-1 self-stretch">
      {months.map((m, i) => (
        <span key={m} className="absolute inset-y-0 border-l border-border/60" style={{ left: `${(i / months.length) * 100}%` }} aria-hidden />
      ))}
      {todayX !== null && <span className="pointer-events-none absolute inset-y-0 z-[1] border-l-2 border-danger" style={{ left: `${todayX}%` }} aria-hidden />}
      {children}
    </div>
  );
}
