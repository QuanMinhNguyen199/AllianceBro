import { cn } from "@/lib/utils";

export type StatusTone = "success" | "warning" | "danger" | "info" | "review" | "neutral";

// Full class strings so Tailwind can detect them; do not build names dynamically.
const TONE_CLASSES: Record<StatusTone, string> = {
  success: "border-success-border bg-success-subtle text-success",
  warning: "border-warning-border bg-warning-subtle text-warning",
  danger: "border-danger-border bg-danger-subtle text-danger",
  info: "border-info-border bg-info-subtle text-info",
  review: "border-review-border bg-review-subtle text-review",
  neutral: "border-border bg-muted text-muted-foreground",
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
        "inline-flex max-w-full items-center truncate rounded-full border px-2 text-caption font-medium",
        TONE_CLASSES[tone] ?? TONE_CLASSES.neutral,
        className,
      )}
      title={label}
    >
      {label}
    </span>
  );
}
