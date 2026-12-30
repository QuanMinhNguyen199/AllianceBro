import type { ReactNode } from "react";
import { Inbox, SearchX } from "lucide-react";
import { useTranslations } from "@/classic/i18n";
import { cn } from "@/lib/utils";

interface EmptyStateProps {
  // "no-data": nothing exists yet; "no-results": filters matched nothing.
  variant?: "no-data" | "no-results";
  title?: string;
  description?: string;
  // Only pass an action the user is allowed to perform.
  action?: ReactNode;
  className?: string;
}

export function EmptyState({ variant = "no-data", title, description, action, className }: EmptyStateProps) {
  const t = useTranslations();
  const noResults = variant === "no-results";
  const Icon = noResults ? SearchX : Inbox;
  const text = description ?? (noResults ? t("shared.noResultsHint") : undefined);

  return (
    <div className={cn("flex flex-col items-center gap-2 px-4 py-10 text-center", className)}>
      <Icon className="size-8 text-muted-foreground" aria-hidden />
      <p className="text-card-title font-medium text-foreground">
        {title ?? (noResults ? t("shared.noResultsTitle") : t("shared.emptyTitle"))}
      </p>
      {text && <p className="text-body text-ink-secondary">{text}</p>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}
