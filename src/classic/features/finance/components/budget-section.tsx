import type { ReactNode } from "react";
import { StatCard } from "@/classic/components/shared/display/stat-card";
import { cn } from "@/lib/utils";
import type { LucideIcon } from "lucide-react";

interface MetricProps {
  label: string;
  value: string;
  hint?: string;
  icon: LucideIcon;
  primary?: boolean;
}

export function BudgetMetric({ primary, ...props }: MetricProps) {
  return (
    <StatCard
      {...props}
      className={cn(
        "gap-1.5 p-3 tabular-nums @lg:p-4 [&_span]:whitespace-normal [&_span]:wrap-anywhere [&>div]:items-start [&>div>span]:text-sm [&_svg]:text-primary",
        primary && "border-primary/20 bg-accent [&>span:first-of-type]:text-primary",
      )}
    />
  );
}

interface SectionProps {
  title: string;
  note?: string;
  actions?: ReactNode;
  children: ReactNode;
}

export function BudgetSection({ title, note, actions, children }: SectionProps) {
  return (
    <section className="flex min-w-0 flex-col gap-4 rounded-lg border bg-card p-4 xl:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-card-title font-semibold">{title}</h2>
        {actions}
      </div>
      {children}
      {note && <p className="text-caption text-ink-secondary">{note}</p>}
    </section>
  );
}

export const budgetHead = "h-12 px-3 font-semibold text-accent-foreground";
