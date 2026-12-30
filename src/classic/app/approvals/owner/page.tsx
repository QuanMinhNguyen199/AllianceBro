import { GateScreen } from "@/classic/features/approvals/gate-screen";
import { buildDemoDemands } from "@/features/demands/demo";
import { optionalEnv } from "@/lib/env";

export default function OwnerPage() {
  const demo = optionalEnv("PPM_API_MOCK") === "1";
  return <GateScreen gate="owner" initial={demo ? buildDemoDemands() : null} />;
}
