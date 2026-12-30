"use client";

import { useTransition } from "react";
import { ChevronsUpDown, LogOut } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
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
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={t("profile", { name })}
        aria-busy={pending}
        className="flex w-full cursor-pointer items-center gap-2.5 rounded-lg p-1.5 text-left hover:bg-sidebar-accent focus-visible:outline-2 focus-visible:outline-sidebar-ring data-[state=open]:bg-sidebar-accent"
      >
        <span aria-hidden className="grid size-7 shrink-0 place-items-center rounded-full bg-white text-sm font-semibold text-primary">
          {name.charAt(0).toUpperCase()}
        </span>
        <span className="min-w-0 flex-1 truncate font-medium text-white">{name}</span>
        <ChevronsUpDown aria-hidden className="size-4 shrink-0 text-sidebar-muted" />
      </DropdownMenuTrigger>
      <DropdownMenuContent side="top" align="start" className="w-(--radix-dropdown-menu-trigger-width) min-w-52">
        <DropdownMenuLabel className="font-normal wrap-anywhere text-muted-foreground">{me.user.email || name}</DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuRadioGroup aria-label={t("language")} value={locale} onValueChange={changeLanguage}>
          {languages.map((code) => (
            <DropdownMenuRadioItem key={code} value={code}>{t(`languages.${code}`)}</DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={() => void handleUnauthorizedLogout()}>
          <LogOut aria-hidden /> {t("logout")}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
