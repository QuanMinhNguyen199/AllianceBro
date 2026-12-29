import { cookies } from "next/headers";
import { getRequestConfig } from "next-intl/server";
import { localeCookie, resolveLocale } from "./locale";
import { en, vi } from "./messages";

export default getRequestConfig(async () => {
  const locale = resolveLocale((await cookies()).get(localeCookie)?.value);
  return { locale, messages: { vi, en }[locale], timeZone: "Asia/Ho_Chi_Minh" };
});
