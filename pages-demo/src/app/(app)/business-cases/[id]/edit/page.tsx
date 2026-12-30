import { caseIds } from "@/demo/case-ids";
import { CaseRoute } from "@/demo/routes";
import { buildDemoDemands } from "@/features/demands/demo";

export const generateStaticParams = caseIds;

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  return <CaseRoute id={(await params).id} edit initial={buildDemoDemands()} />;
}
