"use client";

import { BarChart3 } from "lucide-react";
import { useTranslations } from "@/classic/i18n";
import { NoAccess } from "@/classic/components/no-access";
import { PageHeader } from "@/classic/components/shared/display/page-header";
import { useMe } from "@/lib/me";
import { can } from "@/lib/permissions";

export default function AnalyticsPage() {
  const t = useTranslations("portfolio.analytics");
  const { data: me } = useMe();
  if (!can(me, "portfolio.read")) return <NoAccess />;

  // Pending decision: embed the Power BI report or build web charts.
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title={t("title")} description={t("subtitle")} />
      <section className="flex flex-col items-center gap-2 rounded-lg border border-dashed border-border bg-card px-4 py-12 text-center">
        <BarChart3 className="size-8 text-muted-foreground" aria-hidden />
        <p className="text-card-title font-medium">{t("notConfigured")}</p>
        <p className="max-w-xl text-body text-ink-secondary">{t("notConfiguredHint")}</p>
      </section>
    </div>
  );
}
