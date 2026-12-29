import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

const tones = {
  neutral: { icon: "bg-ink-secondary/10 text-ink-secondary", active: "bg-muted border-ink-secondary" },
  info: { icon: "bg-info-subtle text-info", active: "bg-info-subtle border-info" },
  warning: { icon: "bg-warning-subtle text-warning", active: "bg-warning-subtle border-warning" },
  danger: { icon: "bg-danger-subtle text-danger", active: "bg-danger-subtle border-danger" },
  review: { icon: "bg-review-subtle text-review", active: "bg-review-subtle border-review" },
  success: { icon: "bg-success-subtle text-success", active: "bg-success-subtle border-success" },
};

interface SummaryFilterProps {
  label: string;
  count: number;
  hint?: ReactNode;
  icon: LucideIcon;
  tone: keyof typeof tones;
  selected: boolean;
  onSelect: () => void;
  className?: string;
}

export function SummaryFilter({ label, count, hint, icon: Icon, tone, selected, onSelect, className }: SummaryFilterProps) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onSelect}
      className={cn(
        "flex cursor-pointer flex-col gap-2 rounded-lg border p-3 text-left hover:shadow-sm focus-visible:outline-ring sm:flex-row sm:items-center sm:gap-3 xl:gap-2 2xl:gap-3 2xl:px-4",
        selected ? cn(tones[tone].active, "border-2 p-[11px] 2xl:px-[15px]") : "bg-card",
        className,
      )}
    >
      <span className={cn("grid size-9 shrink-0 place-items-center rounded-lg", tones[tone].icon)}>
        <Icon aria-hidden className="size-4" />
      </span>
      <span className="flex flex-col gap-1 text-foreground">
        <span className="text-muted-foreground">{label}</span>
        <span className="text-page-title font-semibold tabular-nums">{count}</span>
        {hint && <span className="text-caption text-muted-foreground">{hint}</span>}
      </span>
    </button>
  );
}
