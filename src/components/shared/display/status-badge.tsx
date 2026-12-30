import { cn } from "@/lib/utils";

export type StatusTone = "success" | "warning" | "danger" | "info" | "review" | "neutral";

// Full class strings so Tailwind can detect them; do not build names dynamically.
const TONE_CLASSES: Record<StatusTone, string> = {
  success: "text-success",
  warning: "text-warning",
  danger: "text-danger",
  info: "text-info",
  review: "text-review",
  neutral: "text-muted-foreground",
};

interface StatusBadgeProps {
  label: string;
  // Features map their own status codes to a tone; unknown codes should fall back to "neutral".
  tone?: StatusTone;
  className?: string;
}

export function StatusBadge({ label, tone = "neutral", className }: StatusBadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex max-w-full items-center gap-2 text-sm font-medium whitespace-nowrap before:size-2 before:shrink-0 before:rounded-full before:bg-current",
        TONE_CLASSES[tone] ?? TONE_CLASSES.neutral,
        className,
      )}
    >
      {label}
    </span>
  );
}
