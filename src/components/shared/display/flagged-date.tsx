import { TriangleAlert } from "lucide-react";
import { cn } from "@/lib/utils";
import type { StatusTone } from "./status-badge";

interface FlaggedDateProps {
  date: string;
  // The status behind the date. It is read out always and written out only when the tone is warning or danger.
  status?: string;
  tone?: StatusTone;
  // In a wide container an icon stands in for the words, for dense tables that have no room for them.
  compact?: boolean;
}

// A date that needs attention says why; colour is never the only sign.
export function FlaggedDate({ date, status, tone = "neutral", compact = false }: FlaggedDateProps) {
  const flagged = !!status && (tone === "warning" || tone === "danger");
  const icon = flagged && compact;
  return (
    <span
      title={icon ? status : undefined}
      className={cn("inline-flex items-center gap-1 whitespace-nowrap tabular-nums", flagged && "font-medium", flagged && (tone === "danger" ? "text-danger" : "text-warning"))}
    >
      {date}
      {icon && <TriangleAlert aria-hidden className="hidden size-3.5 shrink-0 @4xl:block" />}
      {status && <span className={flagged ? (compact ? "@4xl:sr-only" : undefined) : "sr-only"}>· {status}</span>}
    </span>
  );
}
