import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface StatCardProps {
  label: string;
  // Already formatted by the caller (see lib/formatters); values come from the API.
  value: string;
  className?: string;
}

export function StatCard({ label, value, className }: StatCardProps) {
  return (
    <div className={cn("flex min-w-0 flex-col gap-1 bg-card px-4 py-3", className)}>
      <dt className="text-sm whitespace-nowrap text-muted-foreground">{label}</dt>
      <dd className="text-section font-semibold whitespace-nowrap tabular-nums">{value}</dd>
    </div>
  );
}

// One strip with hairlines between the figures; flex growth fills the last row at any width.
export function StatStrip({ className, children }: { className?: string; children: ReactNode }) {
  return <dl className={cn("flex flex-wrap gap-px overflow-hidden rounded-lg border bg-border [&>*]:min-w-fit [&>*]:flex-[1_1_10rem]", className)}>{children}</dl>;
}
