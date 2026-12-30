"use client";

import { useTranslations } from "@/classic/i18n";
import { LanguageSwitcher } from "@/classic/components/language-switcher";
import type { ReactNode, Ref } from "react";
import { LogOut } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/classic/components/ui/dropdown-menu";
import { UiSwitch } from "@/ui-version/ui-switch";
import { handleUnauthorizedLogout } from "@/lib/api";
import type { Me } from "@/lib/me";

interface HeaderProps {
  me: Me;
  title?: ReactNode;
  navigation?: ReactNode;
  tabsRef: Ref<HTMLDivElement>;
}

export function AppHeader({ me, title = "PPM", navigation, tabsRef }: HeaderProps) {
  const t = useTranslations();
  const { name, email } = me.user;
  const displayName = name.trim() || email || t("common.account");

  return (
    <header
      className="group/header flex h-header has-[[role=tablist]]:h-[calc(var(--header-height)+14px)] shrink-0 items-center gap-x-3 border-b bg-card px-page
        max-[22rem]:has-[[role=tablist]]:px-2 max-sm:flex-wrap max-sm:has-[[role=tablist]]:gap-x-1 max-sm:has-[[role=tablist]]:[&>button]:h-8"
    >
      {navigation}
      <div className="flex h-full min-w-0 flex-1 flex-col justify-center max-sm:contents">
        <span className="min-w-0 truncate text-card-title font-semibold text-foreground max-sm:flex-1
          max-sm:group-has-[[role=tablist]]/header:text-sm sm:text-section sm:group-has-[[role=tablist]]/header:pt-2 sm:group-has-[[role=tablist]]/header:pb-0.5 sm:group-has-[[role=tablist]]/header:leading-6">
          {title}
        </span>
        <div ref={tabsRef} className="min-h-0 flex-1 empty:hidden max-sm:order-last max-sm:h-8 max-sm:basis-full max-sm:self-end max-[22rem]:px-2" />
      </div>
      <UiSwitch current="classic" className="max-sm:hidden" />
      <LanguageSwitcher />
      <DropdownMenu>
        <DropdownMenuTrigger
          className="shrink-0 rounded-full p-1 hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring"
          aria-label={t("common.profile", { name: displayName })}
        >
          <span aria-hidden className="grid size-8 max-sm:group-has-[[role=tablist]]/header:size-6 max-sm:group-has-[[role=tablist]]/header:text-sm shrink-0 place-items-center rounded-full bg-primary font-semibold text-primary-foreground">
            {displayName.charAt(0).toUpperCase()}
          </span>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-max max-w-[min(90vw,20rem)]">
          <DropdownMenuGroup>
            <DropdownMenuLabel className="wrap-anywhere">
              {displayName}
              {email && email !== displayName && (
                <span className="block text-caption font-normal text-muted-foreground">{email}</span>
              )}
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <div className="p-1 sm:hidden"><UiSwitch current="classic" className="flex" /></div>
            <DropdownMenuItem onSelect={() => void handleUnauthorizedLogout()}>
              <LogOut aria-hidden /> {t("common.logout")}
            </DropdownMenuItem>
          </DropdownMenuGroup>
        </DropdownMenuContent>
      </DropdownMenu>
    </header>
  );
}
