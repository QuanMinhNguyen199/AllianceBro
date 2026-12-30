import type { ComponentType } from "react";
import { demoUi } from "@/demo/variant";

export const getUiVersion = async () => demoUi;

export function versioned<P extends object>(Classic: ComponentType<P>, Modern: ComponentType<P>) {
  return demoUi === "classic" ? Classic : Modern;
}
