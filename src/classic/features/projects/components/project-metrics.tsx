import type { ComponentProps, ReactNode } from "react";
import { StatCard } from "@/classic/components/shared/display/stat-card";
import { cn } from "@/lib/utils";

const tones = {
  success: "[&_svg]:bg-success-subtle [&_svg]:text-success",
  review: "[&_svg]:bg-review-subtle [&_svg]:text-review",
  warning: "[&_svg]:bg-warning-subtle [&_svg]:text-warning",
  info: "[&_svg]:bg-info-subtle [&_svg]:text-info",
};

export function ProjectMetrics({ children }: { children: ReactNode }) {
  return <div className="grid grid-cols-1 gap-3 @xs:grid-cols-2 @min-[53rem]:grid-cols-4 @min-[68rem]:gap-4">{children}</div>;
}

type ProjectMetricProps = Pick<ComponentProps<typeof StatCard>, "icon" | "label" | "value" | "hint"> & {
  tone: keyof typeof tones;
};

export function ProjectMetric({ tone, ...props }: ProjectMetricProps) {
  return (
    <StatCard
      {...props}
      className={cn(
        "row-span-3 grid grid-rows-subgrid gap-1.5 p-3 tabular-nums @lg:p-4 [&_span]:whitespace-normal [&_span]:wrap-anywhere [&>div]:items-start [&>div>span]:text-sm [&_svg]:size-8 [&_svg]:rounded-lg [&_svg]:p-1.5 @max-sm:[&_svg]:hidden",
        tones[tone],
      )}
    />
  );
}
