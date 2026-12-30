"use client";

import { useSearchParams } from "next/navigation";
import { CaseScreen as ClassicCase } from "@/classic/features/business-cases/case-screen";
import { FundingReviewScreen as ClassicFunding } from "@/classic/features/finance/funding-review-screen";
import { CaseScreen } from "@/features/business-cases/case-screen";
import type { Demand } from "@/features/demands/model";
import { FundingReviewScreen } from "@/features/finance/funding-review-screen";
import { readPage } from "@/features/finance/routes";
import { demoUi } from "./variant";

// Records made in the browser share the page "local" and carry their id in the query, see 404.html.
const useRecordId = (id: string) => {
  const query = useSearchParams();
  return id === "local" ? (query.get("id") ?? id) : decodeURIComponent(id);
};

export function CaseRoute({ id, ...props }: { id: string; edit?: boolean; initial: Demand[] }) {
  const Screen = demoUi === "classic" ? ClassicCase : CaseScreen;
  return <Screen id={useRecordId(id)} {...props} />;
}

export function FundingRoute({ id }: { id: string }) {
  const Screen = demoUi === "classic" ? ClassicFunding : FundingReviewScreen;
  return <Screen projectId={useRecordId(id)} page={readPage(useSearchParams().get("page"))} />;
}
