import type { ReactNode } from "react";
import { buildDemoDemands } from "@/features/demands/demo";
import { AppShell } from "@/components/app-shell";
import { MyActionsProvider } from "@/features/my-actions/provider";
import { buildDemoActions } from "@/features/my-actions/demo";
import { optionalEnv } from "@/lib/env";
import { NewUiProvider } from "@/theme/new-ui-provider";

export default function AppLayout({ children }: { children: ReactNode }) {
  const demo = optionalEnv("PPM_API_MOCK") === "1";
  return (
    <NewUiProvider>
      <MyActionsProvider demands={demo ? buildDemoDemands() : null} data={demo ? buildDemoActions() : null}>
        <AppShell>{children}</AppShell>
      </MyActionsProvider>
    </NewUiProvider>
  );
}
