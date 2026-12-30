import { FundingRoute } from "@/demo/routes";
import { fundingOverviewFixture } from "@/features/finance/fixtures";

export const generateStaticParams = () => ["local", ...fundingOverviewFixture.queue.map((item) => item.projectId)].map((id) => ({ id }));

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  return <FundingRoute id={(await params).id} />;
}
