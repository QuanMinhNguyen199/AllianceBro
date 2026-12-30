import { useId } from "react";
import { cn } from "@/lib/utils";

// Progress of a checklist with a known total. The words carry the meaning; the bar only repeats them at a glance.
export function CheckProgress({ label, value, max, className }: { label: string; value: number; max: number; className?: string }) {
  const id = useId();
  return (
    <div className={cn("space-y-1.5", className)}>
      <p id={id} className="text-sm font-medium tabular-nums">{label}</p>
      <progress
        aria-labelledby={id}
        value={value}
        max={max}
        className={cn(
          "block h-1.5 w-full appearance-none overflow-clip rounded-full border-0 bg-muted",
          "[&::-webkit-progress-bar]:bg-transparent",
          "[&::-webkit-progress-value]:rounded-full [&::-webkit-progress-value]:bg-primary [&::-webkit-progress-value]:[transition:inline-size_160ms_ease-out] motion-reduce:[&::-webkit-progress-value]:[transition:none]",
          "[&::-moz-progress-bar]:rounded-full [&::-moz-progress-bar]:bg-primary",
        )}
      />
    </div>
  );
}
