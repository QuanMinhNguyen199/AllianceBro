import { DemandInboxScreen } from "@/classic/features/demands/demand-inbox-screen";
import { buildDemoDemands } from "@/features/demands/demo";
import { optionalEnv } from "@/lib/env";

export default function DemandsPage() {
  const demo = optionalEnv("PPM_API_MOCK") === "1";
  return <DemandInboxScreen initialRows={demo ? buildDemoDemands() : null} />;
}
