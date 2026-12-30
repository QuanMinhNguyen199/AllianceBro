import { Skeleton } from "@mantine/core";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";

interface LoadingStateProps {
  // "table" mimics table rows, "block" a card or form area.
  variant?: "table" | "block";
  rows?: number;
  className?: string;
}

export function LoadingState({ variant = "table", rows = 5, className }: LoadingStateProps) {
  const t = useTranslations();
  return (
    <div role="status" aria-live="polite" className={cn("flex flex-col gap-2", className)}>
      <span className="sr-only">{t("shared.loading")}</span>
      {variant === "table" ? (
        Array.from({ length: rows }, (_, i) => <Skeleton key={i} h="var(--table-row-height)" />)
      ) : (
        <Skeleton h={160} />
      )}
    </div>
  );
}
