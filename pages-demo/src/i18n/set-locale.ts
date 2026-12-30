import { demoUi, openVariant } from "@/demo/variant";
import { resolveLocale } from "./locale";

export const setLocale = (value: string) => openVariant(demoUi, resolveLocale(value));
