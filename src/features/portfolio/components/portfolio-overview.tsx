"use client";

import type { ReactNode } from "react";
import { Popover, UnstyledButton } from "@mantine/core";
import { useLocale, useTranslations } from "next-intl";
import { HealthBadge } from "@/components/shared/display/health-badge";
import { AttentionCard, UpcomingCard } from "@/features/projects/components/overview-cards";
import { StatusBadge } from "@/components/shared/display/status-badge";
import { EMPTY_VALUE, formatMoney, formatNumber } from "@/lib/formatters";
import { cn } from "@/lib/utils";
import {
  bubblePosition,
  isRunning,
  matrixScale,
  riskLevel,
  riskScore,
  type Phase,
  type PortfolioDashboard,
  type RiskLevel,
} from "../dashboard-model";
import { Section } from "@/components/shared/display/section";
import { noOrphan } from "@/lib/no-orphan";

const LEVEL_BG: Record<RiskLevel, string> = { HIGH: "bg-danger", MEDIUM: "bg-warning", LOW: "bg-success" };
const LEVEL_TONE = { HIGH: "danger", MEDIUM: "warning", LOW: "success" } as const;
const PHASE_BAR: Record<Phase, string> = {
  PLANNING: "bg-primary/20",
  INITIATING: "bg-primary/50",
  EXECUTING: "bg-primary",
  CLOSING: "bg-warning",
  DEFERRED: "bg-review",
  STOPPED: "bg-muted-foreground",
  CLOSED: "bg-success",
};

const compact = (v: number, locale: "vi" | "en") =>
  Math.abs(v) >= 1_000_000 ? `${formatNumber(v / 1_000_000, locale, 2)}M` : Math.abs(v) >= 1000 ? `${formatNumber(v / 1000, locale)}k` : formatNumber(v, locale);

export function PortfolioOverview({ data }: { data: PortfolioDashboard }) {
  const t = useTranslations("portfolio.dashboard");
  return (
    <div className="flex min-w-0 flex-col gap-4 lg:gap-5">
      <div className="grid gap-4 @min-[65rem]:grid-cols-3">
        <AttentionCard
          items={[...data.attention]
            .sort((a, b) => a.order - b.order || a.severity - b.severity)
            .map((item) => ({ ...item, label: t(`alert.${item.kind}`) }))}
        />
        <UpcomingCard title={t("milestonesTitle")} empty={t("milestonesEmpty")} milestones={data.milestones} />
      </div>
      <SummaryCards data={data} />
      <ValueRiskMatrix data={data} />
      <div className="grid gap-4 @min-[57rem]:grid-cols-3">
        <VarianceChart data={data} />
        <LifecycleChart data={data} />
        <BenefitCostChart data={data} />
      </div>
    </div>
  );
}

function SummaryCards({ data }: { data: PortfolioDashboard }) {
  const t = useTranslations("portfolio.dashboard");
  const locale = useLocale();
  const money = (v: number) => formatMoney(v, "EUR", locale);
  const { delivery, finance, benefits, governance } = data.summary;
  const health = [
    { level: "RED", n: delivery.red, bar: "bg-danger" },
    { level: "AMBER", n: delivery.amber, bar: "bg-warning" },
    { level: "GREEN", n: delivery.green, bar: "bg-success" },
    { level: null, n: delivery.notReported, bar: "bg-muted-foreground/30" },
  ] as const;
  const overrun = finance.forecast - finance.budget;

  return (
    <div className="grid gap-4 @min-[32rem]:grid-cols-2 @min-[63rem]:grid-cols-4">
      <Section title={t("deliveryTitle")}>
        <p className="text-section font-semibold tabular-nums">{delivery.total}</p>
        <div className="flex h-2.5 overflow-hidden rounded-full bg-muted" aria-hidden>
          {delivery.total > 0 && health.map(({ level, n, bar }) => (n > 0 ? <span key={level} className={bar} style={{ width: `${(n / delivery.total) * 100}%` }} /> : null))}
        </div>
        <ul className="flex flex-col gap-1 text-sm">
          {health.map(({ level, n }) => (
            <li key={level} className="flex justify-between gap-2"><HealthBadge dot health={level} /><span className="tabular-nums">{n}</span></li>
          ))}
        </ul>
      </Section>
      <Section title={t("financeTitle")}>
        <Figures rows={[
          [t("approvedBudget"), money(finance.budget)],
          [t("actualCost"), money(finance.spent)],
          [t("forecast"), money(finance.forecast)],
          [t(overrun > 0 ? "overrun" : "headroom"), <span key="v" className={overrun > 0 ? "text-danger" : "text-success"}>{money(Math.abs(overrun))}</span>],
        ]} />
      </Section>
      <Section title={t("benefitsTitle")}>
        <p className="text-section font-semibold tabular-nums">{money(benefits.perYear)}</p>
        <Figures rows={[[t("payback"), benefits.paybackYears === null ? EMPTY_VALUE : t("years", { years: formatNumber(benefits.paybackYears, locale, 1) })]]} />
      </Section>
      <Section title={t("governanceTitle")}>
        <p className="text-section font-semibold tabular-nums">{governance.waiting}</p>
        <Figures rows={[[t("waitingBudget"), governance.budgetChange], [t("waitingClosure"), governance.closure], [t("waitingBoard"), governance.board]]} />
      </Section>
    </div>
  );
}

function Figures({ rows }: { rows: [string, ReactNode][] }) {
  return (
    <dl className="grid grid-cols-[1fr_auto] gap-x-3 gap-y-1.5 text-sm">
      {rows.map(([label, value]) => (
        <div key={label} className="contents">
          <dt className="whitespace-nowrap text-ink-secondary">{label}</dt>
          <dd className="text-right font-medium whitespace-nowrap tabular-nums">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

function ValueRiskMatrix({ data }: { data: PortfolioDashboard }) {
  const t = useTranslations("portfolio.dashboard");
  const locale = useLocale();
  const points = data.projects.filter((p) => isRunning(p) && p.forecast > 0);
  const scale = matrixScale(points.map((p) => p.value), data.portfolioAverageValue);
  const maxBudget = Math.max(1, ...points.map((p) => p.budget));
  const avgX = bubblePosition(data.portfolioAverageValue, 0, scale).left;
  const top = [...points].filter((p) => riskScore(p) >= 3).sort((a, b) => riskScore(b) - riskScore(a));

  return (
    <section className="flex min-w-0 flex-col gap-3 rounded-lg border bg-card p-4 wrap-anywhere xl:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-card-title font-semibold">{t("matrixTitle")}</h2>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-ink-secondary">
          {(["HIGH", "MEDIUM", "LOW"] as const).map((l) => (
            <StatusBadge dot key={l} label={t(`level.${l}`)} tone={LEVEL_TONE[l]} />
          ))}
          <span className="inline-flex items-center gap-1.5 whitespace-nowrap"><span className="size-3 rounded-full border border-dashed border-foreground" aria-hidden />{t("legendBorder")}</span>
        </div>
      </div>

      <div className="grid gap-5 @min-[59rem]:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="flex min-w-0 gap-2">
          <span className="rotate-180 text-center text-caption font-medium text-ink-secondary [writing-mode:vertical-rl]">{t("riskAxis")}</span>
          <div className="flex min-w-0 flex-1 flex-col gap-2">
            <div className="min-w-0 flex-1 overflow-x-auto">
              <div className="relative h-full min-h-96 min-w-[34rem] overflow-hidden rounded-lg border">
                <div className="absolute inset-0 grid grid-cols-2 grid-rows-[44.4%_1fr]" style={{ gridTemplateColumns: `${avgX}% 1fr` }}>
                  <Quadrant className="bg-danger-subtle" title={t("quadrant.lowHigh")} />
                  <Quadrant className="bg-warning-subtle" title={t("quadrant.highHigh")} align="right" />
                  <Quadrant className="bg-muted" title={t("quadrant.lowLow")} bottom />
                  <Quadrant className="bg-success-subtle" title={t("quadrant.highLow")} align="right" bottom />
                </div>
                <span className="absolute inset-y-0 border-l-2 border-dashed border-foreground/40" style={{ left: `${avgX}%` }} aria-hidden />
                <div className="absolute inset-x-0 inset-y-16">
                  {[...points]
                    .sort((a, b) => b.budget - a.budget)
                    .map((p) => {
                      const score = riskScore(p);
                      const pos = bubblePosition(p.value, score, scale);
                      const size = 34 + 14 * Math.sqrt(p.budget / maxBudget);
                      const detail = t("bubbleTitle", {
                        code: p.code,
                        name: p.name,
                        lifecycle: t(`lifecycle.${p.lifecycle}`),
                        budget: formatMoney(p.budget, "EUR", locale),
                        value: formatNumber(p.value, locale, 2),
                        score,
                        cost: p.risk.cost,
                        schedule: p.risk.schedule,
                        raid: p.risk.raid,
                        health: p.risk.health,
                      });
                      return (
                        <Popover key={p.code} position="top" withRoles={false}>
                          <Popover.Target>
                          <UnstyledButton
                            aria-haspopup="dialog"
                            aria-label={detail}
                            title={detail}
                            className={cn(
                              "absolute flex -translate-x-1/2 hover:z-10 focus-visible:z-10 translate-y-1/2 items-center justify-center rounded-full border-2 border-card text-[10px] font-semibold text-primary-foreground shadow-sm",
                              LEVEL_BG[riskLevel(score)],
                              p.lifecycle !== "IN_DELIVERY" && "border-dashed",
                            )}
                            style={{ left: `clamp(1.5rem, ${pos.left}%, 100% - 1.5rem)`, bottom: `clamp(1.5rem, ${pos.bottom}%, 100% - 1.5rem)`, width: size, height: size }}
                          >
                            {p.code.replace(/^\D+-/, "")}
                          </UnstyledButton>
                          </Popover.Target>
                          <Popover.Dropdown role="dialog" aria-label={p.name} className="max-w-[min(20rem,85vw)] p-3 text-sm">
                            {detail}
                          </Popover.Dropdown>
                        </Popover>
                      );
                    })}
                </div>
              </div>
            </div>
            <p className="text-center text-caption text-ink-secondary">{t("average", { value: formatNumber(data.portfolioAverageValue, locale, 2) })}</p>
            <p className="text-center text-caption font-medium text-ink-secondary">{t("valueAxis")}</p>
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <h3 className="text-body font-semibold">{t("topTitle")}</h3>
          {top.slice(0, 3).map((p) => (
            <div key={p.code} className="flex flex-col gap-1.5 border-t py-3 text-body">
              <div className="flex items-start justify-between gap-2">
                <span className="font-medium">
                  {p.code} · {p.name}
                </span>
                <StatusBadge className="shrink-0" label={`${riskScore(p)}/8`} tone={LEVEL_TONE[riskLevel(riskScore(p))]} />
              </div>
              <ul className="list-disc pl-4 text-sm text-ink-secondary">
                {p.reasons.map((r) => (
                  <li key={r}>{r}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>

    </section>
  );
}

function VarianceChart({ data }: { data: PortfolioDashboard }) {
  const t = useTranslations("portfolio.dashboard");
  const locale = useLocale();
  const max = Math.max(1, ...data.rollups.map((r) => Math.abs(r.forecastVariance)));
  return (
    <Section title={t("varianceTitle")}>
      <ul className="flex flex-col gap-2">
        {data.rollups.map((r) => {
          const w = (Math.abs(r.forecastVariance) / max) * 50;
          return (
            <li key={r.portfolio} className="grid grid-cols-[minmax(4rem,30%)_1fr_3.5rem] items-center gap-2 text-caption">
              <span className="font-medium">{r.portfolio}</span>
              <div className="relative h-3 rounded-sm bg-muted">
                <span className="absolute inset-y-0 left-1/2 border-l border-foreground/30" aria-hidden />
                <span
                  className={cn("absolute inset-y-0 rounded-sm", r.forecastVariance > 0 ? "bg-danger" : "bg-success")}
                  style={r.forecastVariance > 0 ? { left: "50%", width: `${w}%` } : { right: "50%", width: `${w}%` }}
                />
              </div>
              <span className={cn("text-right tabular-nums", r.forecastVariance > 0 && "text-danger")}>
                {r.forecastVariance > 0 ? "+" : ""}
                {compact(r.forecastVariance, locale)}
              </span>
            </li>
          );
        })}
      </ul>
    </Section>
  );
}

function LifecycleChart({ data }: { data: PortfolioDashboard }) {
  const t = useTranslations("portfolio.dashboard");
  const phases = Object.keys(PHASE_BAR) as Phase[];
  const total = phases.reduce((s, p) => s + data.lifecycleCounts[p], 0);
  return (
    <Section title={t("lifecycleTitle")}>
      <div className="flex h-4 overflow-hidden rounded-full bg-muted" aria-hidden>
        {total > 0 &&
          phases.map((p) =>
            data.lifecycleCounts[p] > 0 ? <span key={p} className={PHASE_BAR[p]} style={{ width: `${(data.lifecycleCounts[p] / total) * 100}%` }} /> : null,
          )}
      </div>
      <ul className="grid grid-cols-2 gap-1 text-caption">
        {phases.map((p) => (
          <Legend key={p} className={PHASE_BAR[p]}>
            {t(`phase.${p}`)} <span className="tabular-nums text-ink-secondary">{data.lifecycleCounts[p]}</span>
          </Legend>
        ))}
      </ul>
    </Section>
  );
}

function BenefitCostChart({ data }: { data: PortfolioDashboard }) {
  const t = useTranslations("portfolio.dashboard");
  const locale = useLocale();
  const max = Math.max(1, ...data.rollups.flatMap((r) => [r.benefitsPerYear, r.forecast]));
  return (
    <Section title={t("benefitCostTitle")}>
      <ul className="flex flex-col gap-2.5">
        {data.rollups.map((r) => (
          <li key={r.portfolio} className="flex flex-col gap-1 text-caption">
            <span className="flex flex-wrap justify-between gap-x-2">
              <span className="font-medium">{r.portfolio}</span>
              <span className="text-ink-secondary">{t("benefitCostLine", { benefit: compact(r.benefitsPerYear, locale), cost: compact(r.forecast, locale) })}</span>
            </span>
            <div className="h-1.5 rounded-full bg-muted" aria-hidden>
              <div className="h-full rounded-full bg-success" style={{ width: `${(r.benefitsPerYear / max) * 100}%` }} />
            </div>
            <div className="h-1.5 rounded-full bg-muted" aria-hidden>
              <div className="h-full rounded-full bg-primary" style={{ width: `${(r.forecast / max) * 100}%` }} />
            </div>
          </li>
        ))}
      </ul>
    </Section>
  );
}

function Quadrant({ className, title, align = "left", bottom = false }: { className: string; title: string; align?: "left" | "right"; bottom?: boolean }) {
  return (
    <div className={cn("flex min-w-0 flex-col p-2 text-caption", className, align === "right" && "items-end text-right", bottom ? "justify-end" : "justify-start", !bottom && "pt-3")}>
      <span className="font-semibold">{noOrphan(title)}</span>
    </div>
  );
}

function Legend({ className, children }: { className: string; children: ReactNode }) {
  return (
    <li className="inline-flex items-center gap-1.5">
      <span className={cn("size-2.5 shrink-0 rounded-sm", className)} aria-hidden />
      {children}
    </li>
  );
}
