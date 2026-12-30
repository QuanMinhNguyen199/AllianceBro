import { FundingReviewScreen } from "@/classic/features/finance/funding-review-screen";
import { readFundingProjectId, readPage } from "@/features/finance/routes";

export default async function FundingReviewPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ page?: string | string[] }>;
}) {
  const [{ id }, query] = await Promise.all([params, searchParams]);
  return <FundingReviewScreen projectId={readFundingProjectId(id)} page={readPage(query.page)} />;
}
