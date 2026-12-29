import type { vi } from "./messages";

export const localeCookie = "ppm-locale";
export type Locale = "vi" | "en";

export function resolveLocale(value?: string): Locale {
  return value === "en" ? "en" : "vi";
}

declare module "next-intl" {
  interface AppConfig {
    Locale: Locale;
    Messages: typeof vi;
  }
}
