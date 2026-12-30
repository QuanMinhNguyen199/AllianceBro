import * as intl from "next-intl";

// The classic UI is frozen with its own messages, so its keys are not checked against the new ones.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const useTranslations = intl.useTranslations as unknown as <N extends string>(namespace?: N) => any;
export const { useFormatter, useLocale, useNow } = intl;
