import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

interface StatCardProps {
  label: string;
  // Already formatted by the caller (see lib/formatters); values come from the API.
  value: string;
  hint?: string;
  icon?: LucideIcon;
  // When set the card acts as a filter toggle (e.g. KPI tiles above a list).
  selected?: boolean;
  onClick?: () => void;
  className?: string;
}

export function StatCard({ label, value, hint, icon: Icon, selected = false, onClick, className }: StatCardProps) {
  const content = (
    <>
      <div className="flex items-center justify-between gap-2">
        <span className="truncate text-caption font-medium text-ink-secondary">{label}</span>
        {Icon && <Icon className="size-4 shrink-0 text-muted-foreground" aria-hidden />}
      </div>
      <span className="truncate text-section font-semibold text-foreground">{value}</span>
      {hint && <span className="truncate text-caption text-muted-foreground">{hint}</span>}
    </>
  );

  const base = cn(
    "flex min-w-0 flex-col gap-1 rounded-lg border p-4 text-left",
    selected ? "border-selected-border bg-selected" : "border-border bg-card text-card-foreground",
    className,
  );

  if (!onClick) return <div className={base}>{content}</div>;

  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={cn(
        base,
        "outline-none hover:bg-row-hover focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
      )}
    >
      {content}
    </button>
  );
}
