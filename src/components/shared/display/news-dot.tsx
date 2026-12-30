import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";

// Says "something new here" without a number. Positioned so the hidden text cannot stretch the page.
export function NewsDot({ className }: { className?: string }) {
  const t = useTranslations("shared");
  return (
    <span data-news-dot className={cn("relative size-2 shrink-0 rounded-full bg-notify", className)}>
      <span className="sr-only">{t("hasNew")}</span>
    </span>
  );
}
