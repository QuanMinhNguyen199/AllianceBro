import { useTranslations } from "@/classic/i18n";
import { Skeleton } from "@/classic/components/ui/skeleton";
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
        Array.from({ length: rows }, (_, i) => <Skeleton key={i} className="h-table-row w-full" />)
      ) : (
        <Skeleton className="h-40 w-full" />
      )}
    </div>
  );
}
