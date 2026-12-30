import { ArchitectureScreen } from "@/classic/features/approvals/architecture-screen";
import { buildDemoDemands } from "@/features/demands/demo";
import { optionalEnv } from "@/lib/env";

export default function ArchitecturePage() {
  const demo = optionalEnv("PPM_API_MOCK") === "1";
  return <ArchitectureScreen initial={demo ? buildDemoDemands() : null} />;
}
