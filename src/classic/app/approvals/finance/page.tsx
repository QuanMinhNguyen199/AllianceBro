import { GateScreen } from "@/classic/features/approvals/gate-screen";
import { buildDemoDemands } from "@/features/demands/demo";
import { optionalEnv } from "@/lib/env";

export default function FinancePage() {
  const demo = optionalEnv("PPM_API_MOCK") === "1";
  return <GateScreen gate="finance" initial={demo ? buildDemoDemands() : null} />;
}
