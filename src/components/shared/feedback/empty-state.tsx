import type { ReactNode } from "react";
import { Inbox, SearchX } from "lucide-react";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";

interface EmptyStateProps {
  // "no-data": nothing exists yet; "no-results": filters matched nothing.
  variant?: "no-data" | "no-results";
  title?: string;
  // Only pass an action the user is allowed to perform.
  action?: ReactNode;
  className?: string;
}

export function EmptyState({ variant = "no-data", title, action, className }: EmptyStateProps) {
  const t = useTranslations();
  const noResults = variant === "no-results";
  const Icon = noResults ? SearchX : Inbox;

  return (
    <div className={cn("flex flex-col items-center gap-2 px-4 py-10 text-center", className)}>
      <Icon className="size-6 text-muted-foreground" aria-hidden />
      <p className="font-medium text-ink-secondary">
        {title ?? (noResults ? t("shared.noResultsTitle") : t("shared.emptyTitle"))}
      </p>
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}
