import { cn } from "@/lib/utils";
import { NewsDot } from "@/components/shared/display/news-dot";

interface FilterChipsProps<T extends string> {
  label: string;
  options: { value: T; label: string; isNew?: boolean }[];
  value: T;
  onChange: (value: T) => void;
  className?: string;
}

export function FilterChips<T extends string>({ label, options, value, onChange, className }: FilterChipsProps<T>) {
  return (
    <div role="group" aria-label={label} className={cn("flex flex-wrap gap-1.5", className)}>
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={selected}
            onClick={() => onChange(option.value)}
            className={cn(
              "flex h-control cursor-pointer items-center gap-2 rounded-lg border px-3 text-sm font-medium whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
              selected ? "border-primary bg-primary text-primary-foreground" : "bg-card text-ink-secondary hover:bg-accent hover:text-primary",
            )}
          >
            {option.label}
            {option.isNew && <NewsDot />}
          </button>
        );
      })}
    </div>
  );
}
