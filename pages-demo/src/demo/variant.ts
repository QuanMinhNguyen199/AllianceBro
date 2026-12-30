import { resolveLocale, type Locale } from "@/i18n/locale";
import { resolveUiVersion, type UiVersion } from "@/ui-version/version";

export const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
const siteRoot = process.env.NEXT_PUBLIC_SITE_ROOT ?? "";
export const demoUi = resolveUiVersion(process.env.NEXT_PUBLIC_UI);
export const demoLocale = resolveLocale(process.env.NEXT_PUBLIC_LOCALE);

// Opens the same screen in another language or UI; never settles, because the page is leaving.
export function openVariant(ui: UiVersion, locale: Locale): Promise<never> {
  const { pathname, search } = window.location;
  const prefix = siteRoot + (ui === "classic" ? "/classic" : "") + (locale === "en" ? "/en" : "");
  window.location.assign(prefix + pathname.slice(basePath.length) + search);
  return new Promise(() => {});
}
