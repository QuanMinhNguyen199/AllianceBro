import { AlertCircle } from "lucide-react";
import { useTranslations } from "@/classic/i18n";
import { Button } from "@/classic/components/ui/button";
import { cn } from "@/lib/utils";

interface ErrorStateProps {
  title?: string;
  // Already user-facing, translated message; never pass raw error objects or stack traces.
  message?: string;
  requestId?: string | null;
  onRetry?: () => void;
  retrying?: boolean;
  className?: string;
}

export function ErrorState({ title, message, requestId, onRetry, retrying = false, className }: ErrorStateProps) {
  const t = useTranslations();
  return (
    <div role="alert" className={cn("flex flex-col items-center gap-2 px-4 py-10 text-center", className)}>
      <AlertCircle className="size-8 text-danger" aria-hidden />
      <p className="text-card-title font-medium text-foreground">{title ?? t("shared.errorTitle")}</p>
      <p className="text-body text-ink-secondary">{message ?? t("shared.errorMessage")}</p>
      {requestId && <p className="text-caption text-muted-foreground">{t("shared.requestId", { id: requestId })}</p>}
      {onRetry && (
        <Button variant="outline" className="mt-2" onClick={onRetry} disabled={retrying}>
          {retrying ? t("shared.retrying") : t("common.retry")}
        </Button>
      )}
    </div>
  );
}
