import { demoLocale, openVariant } from "@/demo/variant";
import { resolveUiVersion } from "./version";

export const setUiVersion = (value: string) => openVariant(resolveUiVersion(value), demoLocale);
