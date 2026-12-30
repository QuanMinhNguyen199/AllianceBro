import type { ReactNode } from "react";
import { SegmentedControl, type SegmentedControlProps } from "@mantine/core";

interface ViewToggleProps<T extends string> extends Pick<SegmentedControlProps, "className" | "fullWidth"> {
  label: string;
  value: T;
  options: { value: T; label: ReactNode }[];
  onChange: (value: T) => void;
}

// Switches how the same data is shown (one choice out of a few short ones).
export function ViewToggle<T extends string>({ label, options, ...props }: ViewToggleProps<T>) {
  return <SegmentedControl aria-label={label} data={options} {...props} />;
}
