import type { ReactNode } from "react";
import { buildDemoDemands } from "@/features/demands/demo";
import { AppShell } from "@/components/app-shell";
import { MyActionsProvider } from "@/features/my-actions/provider";
import { buildDemoActions } from "@/features/my-actions/demo";
import { optionalEnv } from "@/lib/env";

export default function AppLayout({ children }: { children: ReactNode }) {
  const demo = optionalEnv("PPM_API_MOCK") === "1";
  return (
    <MyActionsProvider demands={demo ? buildDemoDemands() : null} data={demo ? buildDemoActions() : null}>
      <AppShell demo={demo}>{children}</AppShell>
    </MyActionsProvider>
  );
}
