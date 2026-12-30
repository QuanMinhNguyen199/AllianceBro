import { cookies } from "next/headers";
import { getRequestConfig } from "next-intl/server";
import * as classic from "@/classic/messages";
import { resolveUiVersion, uiVersionCookie } from "@/ui-version/version";
import { localeCookie, resolveLocale } from "./locale";
import { withClassic } from "./classic-messages";
import { en, vi } from "./messages";

export default getRequestConfig(async () => {
  const jar = await cookies();
  const locale = resolveLocale(jar.get(localeCookie)?.value);
  const messages = { vi, en }[locale];
  const isClassic = resolveUiVersion(jar.get(uiVersionCookie)?.value) === "classic";
  return {
    locale,
    messages: isClassic ? withClassic(messages, classic[locale]) : messages,
    timeZone: "Asia/Ho_Chi_Minh",
  };
});
