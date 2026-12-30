"use client";

import { useTransition } from "react";
import { Button, Menu } from "@mantine/core";
import { Check, ChevronDown, Globe } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { setLocale } from "@/i18n/set-locale";

const languages = ["vi", "en"] as const;

export function LanguageSwitcher() {
  const locale = useLocale();
  const t = useTranslations("common");
  const [pending, startTransition] = useTransition();

  function changeLanguage(value: string) {
    if (value !== locale) startTransition(() => setLocale(value));
  }

  return (
    <Menu position="bottom-end" width={192} checkIcon={<Check aria-hidden />}>
      <Menu.Target>
        <Button
          variant="default"
          size="md"
          disabled={pending}
          aria-busy={pending}
          leftSection={<Globe aria-hidden />}
          rightSection={<ChevronDown aria-hidden className="size-3.5 group-aria-expanded:rotate-180" />}
          className="group text-primary aria-expanded:border-primary aria-expanded:bg-accent"
        >
          <span className="sr-only">{t("language")}</span>
          <span className="font-semibold">{locale.toUpperCase()}</span>
        </Button>
      </Menu.Target>
      <Menu.Dropdown aria-label={t("language")}>
        <Menu.RadioGroup value={locale} onChange={changeLanguage}>
          {languages.map((code) => (
            <Menu.RadioItem key={code} value={code} closeMenuOnClick className="min-h-11">{t(`languages.${code}`)}</Menu.RadioItem>
          ))}
        </Menu.RadioGroup>
      </Menu.Dropdown>
    </Menu>
  );
}
