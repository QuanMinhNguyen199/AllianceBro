import { Badge } from "@mantine/core";
import { cn } from "@/lib/utils";

export type StatusTone = "success" | "warning" | "danger" | "info" | "review" | "neutral";

// Full class strings so Tailwind can detect them; do not build names dynamically.
const DOT_CLASSES: Record<StatusTone, string> = {
  success: "text-success",
  warning: "text-warning",
  danger: "text-danger",
  info: "text-info",
  review: "text-review",
  neutral: "text-muted-foreground",
};

// Only exceptions take colour, so they stand out in a dense table; a normal status reads like the text around it.
const TEXT_CLASSES: Partial<Record<StatusTone, string>> = {
  warning: "text-warning",
  danger: "text-danger",
};

interface StatusBadgeProps {
  label: string;
  // Features map their own status codes to a tone; unknown codes should fall back to "neutral".
  tone?: StatusTone;
  // Only where the colour is the key to something else on screen, e.g. a chart legend.
  dot?: boolean;
  className?: string;
}

export function StatusBadge({ label, tone = "neutral", dot = false, className }: StatusBadgeProps) {
  return (
    <Badge
      variant="transparent"
      leftSection={dot ? <span aria-hidden="true" className="size-2 rounded-full bg-current" /> : undefined}
      className={cn("max-w-full", dot ? DOT_CLASSES[tone] ?? DOT_CLASSES.neutral : TEXT_CLASSES[tone] ?? "font-normal text-foreground", className)}
    >
      {label}
    </Badge>
  );
}
