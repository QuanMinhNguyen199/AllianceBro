"use client";

import { Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useLocale, useTranslations } from "@/classic/i18n";
import { NoAccess } from "@/classic/components/no-access";
import { LoadingState } from "@/classic/components/shared/feedback/loading-state";
import { FundingOverview } from "@/classic/features/finance/funding-overview-screen";
import { useFundingQueue } from "@/features/finance/funding-context";
import { applyHandlings } from "@/features/finance/funding-review";
import { useFundingDecisions, useStoppedHandling } from "@/features/finance/mutations";
import { fundingReviewUrl, readPage } from "@/features/finance/routes";
import type { RemainingBudgetHandling, StoppedProjectItem } from "@/features/finance/types";
import { formatMoney } from "@/lib/formatters";
import { useMe } from "@/lib/me";
import { can } from "@/lib/permissions";

export default function FundingPage() {
  const { data: me } = useMe();
  if (!can(me, "finance.funding.read")) return <NoAccess />;

  return (
    <Suspense fallback={<LoadingState variant="block" />}>
      <FundingScreen />
    </Suspense>
  );
}

function FundingScreen() {
  const t = useTranslations("finance.funding.detail");
  const locale = useLocale();
  const router = useRouter();
  const params = useSearchParams();
  const { data: me } = useMe();
  const funding = useFundingQueue();
  const { decisions } = useFundingDecisions();
  const { handlings, confirm } = useStoppedHandling();
  const tf = useTranslations("finance.funding");
  const decided = params.get("decided");
  const page = readPage(params.get("page"));
  const go = decisions?.find((d) => d.projectId === decided && d.type === "GO");

  function confirmHandling(project: StoppedProjectItem, handling: RemainingBudgetHandling, targetBucket: string | null) {
    if (!confirm({ projectId: project.projectId, handling, targetBucket, at: new Date().toISOString() })) return null;
    return tf("handled", {
      code: project.code,
      amount: formatMoney(project.remaining, "EUR", locale),
      handling: tf(`handling${handling}`),
      target: targetBucket ? tf("targetSuffix", { bucket: targetBucket }) : "",
    });
  }

  if (funding === undefined) return <p>{t("unavailable")}</p>;
  if (!funding) return <LoadingState variant="block" />;
  return (
    <FundingOverview
      data={applyHandlings(funding.overview, handlings ?? [])}
      notice={
        go
          ? t("goDone", { code: go.code, bucket: go.bucket ?? "-", costCenter: go.costCenter ?? "-", amount: formatMoney(go.amount, "EUR", locale) })
          : null
      }
      onConfirmHandling={can(me, "finance.funding.write") ? confirmHandling : undefined}
      listPage={page}
      onReview={(projectId, current) => router.push(fundingReviewUrl(projectId, current, params))}
    />
  );
}
