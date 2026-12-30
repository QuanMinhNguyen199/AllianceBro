import { CaseScreen } from "@/classic/features/business-cases/case-screen";
import { buildDemoDemands } from "@/features/demands/demo";
import { optionalEnv } from "@/lib/env";

export default function NewCasePage() {
  const demo = optionalEnv("PPM_API_MOCK") === "1";
  return <CaseScreen edit initial={demo ? buildDemoDemands() : null} />;
}
