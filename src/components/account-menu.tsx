"use client";

import { useTransition } from "react";
import { Check, ChevronsUpDown, LogOut } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { Menu, UnstyledButton } from "@mantine/core";
import { setLocale } from "@/i18n/set-locale";
import { handleUnauthorizedLogout } from "@/lib/api";
import type { Me } from "@/lib/me";

const languages = ["vi", "en"] as const;

export function AccountMenu({ me }: { me: Me }) {
  const t = useTranslations("common");
  const locale = useLocale();
  const [pending, startTransition] = useTransition();
  const name = me.user.name.trim() || me.user.email || t("account");

  function changeLanguage(value: string) {
    if (value !== locale) startTransition(() => setLocale(value));
  }

  return (
    <Menu position="top-start" width="target" checkIcon={<Check aria-hidden />}>
      <Menu.Target>
        <UnstyledButton
          aria-label={t("profile", { name })}
          aria-busy={pending}
          className="flex w-full items-center gap-2.5 rounded-lg p-1.5 text-left hover:bg-sidebar-accent focus-visible:outline-sidebar-ring aria-expanded:bg-sidebar-accent"
        >
          <span aria-hidden className="grid size-7 shrink-0 place-items-center rounded-full bg-white text-sm font-semibold text-primary">
            {name.charAt(0).toUpperCase()}
          </span>
          <span className="min-w-0 flex-1 truncate font-medium text-white">{name}</span>
          <ChevronsUpDown aria-hidden className="size-4 shrink-0 text-sidebar-muted" />
        </UnstyledButton>
      </Menu.Target>
      <Menu.Dropdown>
        <Menu.Label className="wrap-anywhere">{me.user.email || name}</Menu.Label>
        <Menu.Divider />
        <Menu.RadioGroup aria-label={t("language")} value={locale} onChange={changeLanguage}>
          {languages.map((code) => (
            <Menu.RadioItem key={code} value={code} closeMenuOnClick>{t(`languages.${code}`)}</Menu.RadioItem>
          ))}
        </Menu.RadioGroup>
        <Menu.Divider />
        <Menu.Item leftSection={<LogOut aria-hidden />} onClick={() => void handleUnauthorizedLogout()}>{t("logout")}</Menu.Item>
      </Menu.Dropdown>
    </Menu>
  );
}
