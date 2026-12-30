"use client";

import type { ReactNode } from "react";
import { MantineProvider } from "@mantine/core";
import { cssVariables, theme } from "./mantine-theme";

// Mounted by the new UI only (app shell and sign-in); the classic UI never renders inside it.
export function NewUiProvider({ children }: { children: ReactNode }) {
  return (
    <MantineProvider theme={theme} cssVariablesResolver={cssVariables} forceColorScheme="light">
      {children}
    </MantineProvider>
  );
}
