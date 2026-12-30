"use client";

import type { ReactNode } from "react";
import { Activity, Landmark, TrendingUp, Wallet, type LucideIcon } from "lucide-react";
import { Popover } from "radix-ui";
import { useLocale, useTranslations } from "@/classic/i18n";
import { StatusBadge } from "@/classic/components/shared/display/status-badge";
import { formatMoney, formatNumber, formatPercent } from "@/lib/formatters";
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
} from "@/features/portfolio/dashboard-model";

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
  return (
    <div className="flex min-w-0 flex-col gap-4 lg:gap-5">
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
  const healthBars = [
    { n: delivery.green, c: "bg-success" },
    { n: delivery.amber, c: "bg-warning" },
    { n: delivery.red, c: "bg-danger" },
    { n: delivery.notReported, c: "bg-muted-foreground/30" },
  ];
  const overrun = finance.forecast - finance.budget;
  const spentRatio = finance.budget ? finance.spent / finance.budget : 0;

  return (
    <div className="grid gap-3 @min-[32rem]:grid-cols-2 @min-[63rem]:grid-cols-4 @min-[68rem]:gap-4">
      <Card icon={Activity} tone="bg-info-subtle text-info" title={t("deliveryTitle")} footer={t("deliveryFooter")}>
        <p className="text-section font-semibold tabular-nums">{delivery.total}</p>
        <p className="-mt-2 text-caption text-ink-secondary">{t("deliveryCaption")}</p>
        <div className="flex h-2.5 overflow-hidden rounded-full bg-muted" aria-hidden>
          {delivery.total > 0 && healthBars.map((b, i) => (b.n > 0 ? <span key={i} className={b.c} style={{ width: `${(b.n / delivery.total) * 100}%` }} /> : null))}
        </div>
        <p className="text-caption text-ink-secondary">
          {t("deliveryCounts", { green: delivery.green, amber: delivery.amber, red: delivery.red, none: delivery.notReported })}
        </p>
      </Card>
      <Card icon={Wallet} tone="bg-warning-subtle text-warning" title={t("financeTitle")}>
        <dl className="grid grid-cols-[1fr_auto] gap-x-2 gap-y-1 text-sm">
          <dt className="text-ink-secondary">{t("approvedBudget")}</dt>
          <dd className="text-right font-medium tabular-nums">{money(finance.budget)}</dd>
          <dt className="text-ink-secondary">{t("forecast")}</dt>
          <dd className="text-right font-medium tabular-nums">{money(finance.forecast)}</dd>
        </dl>
        <p className={cn("text-caption", overrun > 0 ? "text-danger" : "text-success")}>
          {overrun > 0 ? t("overrun", { amount: money(overrun) }) : t("headroom", { amount: money(-overrun) })}
        </p>
        <p className="flex flex-wrap justify-between gap-1 text-sm">
          <span className="text-ink-secondary">{t("actualCost")}</span>
          <span className="font-medium tabular-nums">{money(finance.spent)}</span>
        </p>
        <div className="h-1.5 overflow-hidden rounded-full bg-muted" aria-hidden>
          <div className="h-full bg-primary" style={{ width: `${Math.min(1, spentRatio) * 100}%` }} />
        </div>
        <p className="text-caption font-medium">{t("spentShare", { value: formatPercent(spentRatio, "ratio", locale, 0) })}</p>
      </Card>
      <Card icon={TrendingUp} tone="bg-success-subtle text-success" title={t("benefitsTitle")} footer={t("benefitsFooter")}>
        <p className="text-section font-semibold tabular-nums">{money(benefits.perYear)}</p>
        <p className="-mt-2 text-caption text-ink-secondary">{t("benefitsCaption")}</p>
        <p className="text-body">
          {benefits.paybackYears === null ? t("paybackNone") : t("payback", { years: formatNumber(benefits.paybackYears, locale, 1) })}
        </p>
      </Card>
      <Card icon={Landmark} tone="bg-review-subtle text-review" title={t("governanceTitle")} footer={t("governanceFooter")}>
        <p className="text-section font-semibold tabular-nums">{governance.waiting}</p>
        <p className="-mt-2 text-caption text-ink-secondary">{t("governanceCaption")}</p>
        <p className="text-body">{t("governanceCounts", { budget: governance.budgetChange, closure: governance.closure, board: governance.board })}</p>
      </Card>
    </div>
  );
}

function ValueRiskMatrix({ data }: { data: PortfolioDashboard }) {
  const t = useTranslations("portfolio.dashboard");
  const locale = useLocale();
  const points = data.projects.filter((p) => isRunning(p) && p.forecast > 0);
  const scale = matrixScale(points.map((p) => p.value), data.portfolioAverageValue);
  const maxBudget = Math.max(1, ...points.map((p) => p.budget));
  const levels = { HIGH: 0, MEDIUM: 0, LOW: 0 };
  for (const p of points) levels[riskLevel(riskScore(p))]++;
  const avgX = bubblePosition(data.portfolioAverageValue, 0, scale).left;
  const top = [...points].filter((p) => riskScore(p) >= 3).sort((a, b) => riskScore(b) - riskScore(a));

  return (
    <section className="flex min-w-0 flex-col gap-3 rounded-lg border bg-card p-4 wrap-anywhere xl:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-card-title font-semibold">{t("matrixTitle")}</h2>
          <p className="text-caption text-ink-secondary">{t("matrixHint", { count: points.length })}</p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {(["HIGH", "MEDIUM", "LOW"] as const).map((l) => (
            <StatusBadge key={l} label={t(`level.${l}`, { count: levels[l] })} tone={LEVEL_TONE[l]} />
          ))}
        </div>
      </div>

      <div className="grid gap-5 @min-[59rem]:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="flex min-w-0 gap-2">
          <span className="rotate-180 text-center text-caption font-medium text-ink-secondary [writing-mode:vertical-rl]">{t("riskAxis")}</span>
          <div className="flex min-w-0 flex-1 flex-col gap-2">
            <div className="min-w-0 flex-1 overflow-x-auto">
              <div className="relative h-full min-h-96 min-w-[46rem] overflow-hidden rounded-lg border">
                <div className="absolute inset-0 grid grid-cols-2 grid-rows-[44.4%_1fr]" style={{ gridTemplateColumns: `${avgX}% 1fr` }}>
                  <Quadrant className="bg-danger-subtle" title={t("quadrant.lowHigh")} hint={t("quadrant.lowHighHint")} />
                  <Quadrant className="bg-warning-subtle" title={t("quadrant.highHigh")} hint={t("quadrant.highHighHint")} align="right" />
                  <Quadrant className="bg-muted" title={t("quadrant.lowLow")} hint={t("quadrant.lowLowHint")} bottom />
                  <Quadrant className="bg-success-subtle" title={t("quadrant.highLow")} hint={t("quadrant.highLowHint")} align="right" bottom />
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
                        <Popover.Root key={p.code}>
                          <Popover.Trigger
                            aria-label={detail}
                            title={detail}
                            className={cn(
                              "absolute flex cursor-pointer -translate-x-1/2 hover:z-10 focus-visible:z-10 focus-visible:ring-2 focus-visible:ring-ring translate-y-1/2 items-center justify-center rounded-full border-2 border-card text-[10px] font-semibold text-primary-foreground shadow-sm",
                              LEVEL_BG[riskLevel(score)],
                              p.lifecycle !== "IN_DELIVERY" && "border-dashed",
                            )}
                            style={{ left: `clamp(1.5rem, ${pos.left}%, 100% - 1.5rem)`, bottom: `clamp(1.5rem, ${pos.bottom}%, 100% - 1.5rem)`, width: size, height: size }}
                          >
                            {p.code.replace(/^\D+-/, "")}
                          </Popover.Trigger>
                          <Popover.Portal>
                            <Popover.Content sideOffset={6} collisionPadding={12} aria-label={p.name} className="z-50 max-w-[min(20rem,85vw)] rounded-lg border bg-card p-3 text-sm shadow-md">
                              {detail}
                            </Popover.Content>
                          </Popover.Portal>
                        </Popover.Root>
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
          <h3 className="text-body font-semibold">{t("topTitle", { count: top.length })}</h3>
          {top.slice(0, 3).map((p) => (
            <div key={p.code} className="flex flex-col gap-1.5 rounded-md border border-border p-3 text-body">
              <div className="flex items-start justify-between gap-2">
                <span>
                  <span className="font-semibold">{p.code}</span> {p.name}
                </span>
                <StatusBadge className="shrink-0" label={`${riskScore(p)}/8`} tone={LEVEL_TONE[riskLevel(riskScore(p))]} />
              </div>
              <ul className="list-disc pl-4 text-caption text-ink-secondary">
                {p.reasons.map((r) => (
                  <li key={r}>{r}</li>
                ))}
              </ul>
              <p className="text-caption text-ink-secondary">
                {t("topValue", { value: formatNumber(p.value, locale, 2), position: t(p.value >= data.portfolioAverageValue ? "above" : "below") })}
              </p>
            </div>
          ))}
          {top.length > 3 && <p className="text-caption text-ink-secondary">{t("topMore", { count: top.length - 3 })}</p>}
        </div>
      </div>

      <ul className="flex flex-wrap gap-x-4 gap-y-1 text-caption text-ink-secondary">
        <Legend className="bg-danger">{t("legendHigh")}</Legend>
        <Legend className="bg-warning">{t("legendMedium")}</Legend>
        <Legend className="bg-success">{t("legendLow")}</Legend>
        <li>{t("legendBorder")}</li>
        <li>{t("legendSize")}</li>
      </ul>
      <p className="text-caption text-ink-secondary">{t("howToRead")}</p>
    </section>
  );
}

function VarianceChart({ data }: { data: PortfolioDashboard }) {
  const t = useTranslations("portfolio.dashboard");
  const locale = useLocale();
  const max = Math.max(1, ...data.rollups.map((r) => Math.abs(r.forecastVariance)));
  return (
    <Card title={t("varianceTitle")} hint={t("varianceHint")}>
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
    </Card>
  );
}

function LifecycleChart({ data }: { data: PortfolioDashboard }) {
  const t = useTranslations("portfolio.dashboard");
  const phases = Object.keys(PHASE_BAR) as Phase[];
  const total = phases.reduce((s, p) => s + data.lifecycleCounts[p], 0);
  return (
    <Card title={t("lifecycleTitle")} hint={t("lifecycleHint")}>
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
    </Card>
  );
}

function BenefitCostChart({ data }: { data: PortfolioDashboard }) {
  const t = useTranslations("portfolio.dashboard");
  const locale = useLocale();
  const max = Math.max(1, ...data.rollups.flatMap((r) => [r.benefitsPerYear, r.forecast]));
  return (
    <Card title={t("benefitCostTitle")} hint={t("benefitCostHint")}>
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
    </Card>
  );
}

function Quadrant({ className, title, hint, align = "left", bottom = false }: { className: string; title: string; hint: string; align?: "left" | "right"; bottom?: boolean }) {
  return (
    <div className={cn("flex min-w-0 flex-col p-2 text-caption", className, align === "right" && "items-end text-right", bottom ? "justify-end" : "justify-start", !bottom && "pt-3")}>
      <span className="font-semibold">{title}</span>
      <span className="text-ink-secondary">{hint}</span>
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

function Card({ title, hint, footer, children, icon: Icon, tone }: { title: string; hint?: string; footer?: string; children: ReactNode; icon?: LucideIcon; tone?: string }) {
  return (
    <section className="flex min-w-0 flex-col gap-3 rounded-lg border bg-card p-4 wrap-anywhere xl:p-5">
      <div className="space-y-1">
        <h2 className="flex items-center justify-between gap-2 text-card-title font-semibold">
          {title}
          {Icon && <Icon aria-hidden className={cn("size-8 shrink-0 rounded-lg p-1.5", tone)} />}
        </h2>
        {hint && <p className="text-caption text-ink-secondary">{hint}</p>}
      </div>
      {children}
      {footer && <p className="mt-auto border-t pt-3 text-caption text-ink-secondary">{footer}</p>}
    </section>
  );
}
