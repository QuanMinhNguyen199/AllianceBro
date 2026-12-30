import type { ReactNode } from "react";
import { Paper } from "@mantine/core";
import { cn } from "@/lib/utils";

export interface Fact {
  label: string;
  value: ReactNode;
}

// Short facts side by side, each with its label above. Two columns when there is no room for one line.
export function FactStrip({ facts, className }: { facts: readonly Fact[]; className?: string }) {
  return (
    <div className={cn("@container min-w-0", className)}>
      <dl className="grid grid-cols-[auto_auto] gap-x-4 gap-y-3 @2xl:flex @2xl:flex-wrap @2xl:gap-x-6">
        {facts.map(({ label, value }) => (
          <div key={label} className="min-w-0 space-y-0.5 @2xl:not-first:border-l @2xl:not-first:pl-6">
            <dt className="text-caption whitespace-nowrap text-muted-foreground">{label}</dt>
            <dd className="text-sm font-medium tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

interface RecordHeaderProps {
  // The name of the record, or the control that picks it.
  title: ReactNode;
  actions?: ReactNode;
  facts: readonly Fact[];
}

// What this page is about: the top card on every page that shows one record.
export function RecordHeader({ title, actions, facts }: RecordHeaderProps) {
  return (
    <Paper component="header" withBorder className="flex min-w-0 flex-col gap-4 p-4 xl:px-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        {typeof title === "string" ? <h1 className="min-w-0 text-xl font-semibold wrap-anywhere sm:text-page-title">{title}</h1> : title}
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </div>
      <FactStrip facts={facts} className="border-t pt-3" />
    </Paper>
  );
}
