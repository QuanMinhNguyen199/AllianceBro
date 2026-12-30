import { getRequestConfig } from "next-intl/server";
import * as classic from "@/classic/messages";
import { demoLocale, demoUi } from "@/demo/variant";
import { withClassic } from "./classic-messages";
import { en, vi } from "./messages";

export default getRequestConfig(async () => {
  const messages = { vi, en }[demoLocale];
  return {
    locale: demoLocale,
    messages: demoUi === "classic" ? withClassic(messages, classic[demoLocale]) : messages,
    timeZone: "Asia/Ho_Chi_Minh",
  };
});
