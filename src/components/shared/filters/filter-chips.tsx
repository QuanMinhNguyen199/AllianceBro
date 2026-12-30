import { Button } from "@mantine/core";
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
          <Button
            key={option.value}
            size="md"
            variant={selected ? "filled" : "default"}
            aria-pressed={selected}
            onClick={() => onChange(option.value)}
            rightSection={option.isNew && <NewsDot />}
            className={selected ? undefined : "text-ink-secondary"}
          >
            {option.label}
          </Button>
        );
      })}
    </div>
  );
}
