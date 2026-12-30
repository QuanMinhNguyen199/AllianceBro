"use client";

import { BarChart3 } from "lucide-react";
import { useTranslations } from "next-intl";
import { NoAccess } from "@/components/no-access";
import { useMe } from "@/lib/me";
import { can } from "@/lib/permissions";

export default function AnalyticsPage() {
  const t = useTranslations("portfolio.analytics");
  const { data: me } = useMe();
  if (!can(me, "portfolio.read")) return <NoAccess />;

  // Pending decision: embed the Power BI report or build web charts.
  return (
    <div className="flex flex-col gap-6">
      <h1 className="sr-only">{t("title")}</h1>
      <section className="flex flex-col items-center gap-2 rounded-lg border border-dashed border-border bg-card px-4 py-12 text-center">
        <BarChart3 className="size-8 text-muted-foreground" aria-hidden />
        <p className="text-card-title font-medium">{t("notConfigured")}</p>
      </section>
    </div>
  );
}
