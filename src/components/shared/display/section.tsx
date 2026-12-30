import type { ReactNode } from "react";
import { Paper } from "@mantine/core";
import { cn } from "@/lib/utils";

interface SectionProps {
  title?: string;
  // Controls that belong to this section only.
  actions?: ReactNode;
  className?: string;
  children: ReactNode;
}

export function Section({ title, actions, className, children }: SectionProps) {
  return (
    <Paper component="section" withBorder className={cn("@container flex min-w-0 flex-col gap-4 p-4 xl:p-5", className)}>
      {(title || actions) && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          {title && <h2 className="text-card-title font-semibold">{title}</h2>}
          {actions}
        </div>
      )}
      {children}
    </Paper>
  );
}
