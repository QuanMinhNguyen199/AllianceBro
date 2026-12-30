import { CaseScreen } from "@/classic/features/business-cases/case-screen";
import { buildDemoDemands } from "@/features/demands/demo";
import { optionalEnv } from "@/lib/env";

export default async function CasePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const demo = optionalEnv("PPM_API_MOCK") === "1";
  return <CaseScreen id={id} edit initial={demo ? buildDemoDemands() : null} />;
}
