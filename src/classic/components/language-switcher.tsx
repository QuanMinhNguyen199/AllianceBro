"use client";

import { useTransition } from "react";
import { ChevronDown, Globe } from "lucide-react";
import { useLocale, useTranslations } from "@/classic/i18n";
import { setLocale } from "@/i18n/set-locale";
import { Button } from "@/classic/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/classic/components/ui/dropdown-menu";

const languages = ["vi", "en"] as const;

export function LanguageSwitcher() {
  const locale = useLocale();
  const t = useTranslations("common");
  const [pending, startTransition] = useTransition();

  function changeLanguage(value: string) {
    if (value !== locale) startTransition(() => setLocale(value));
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="outline"
          disabled={pending}
          aria-busy={pending}
          className="group h-9 max-sm:group-has-[[role=tablist]]/header:px-1.5 max-sm:group-has-[[role=tablist]]/header:[&_svg]:hidden cursor-pointer gap-2 bg-card px-3 text-primary shadow-none hover:bg-accent hover:text-primary data-[state=open]:border-primary data-[state=open]:bg-accent"
        >
          <Globe aria-hidden />
          <span className="sr-only">{t("language")}</span>
          <span className="font-semibold">{locale.toUpperCase()}</span>
          <ChevronDown aria-hidden className="size-3.5 group-data-[state=open]:rotate-180" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        sideOffset={6}
        collisionPadding={12}
        aria-label={t("language")}
        className="w-48 rounded-xl p-1.5"
      >
        <DropdownMenuRadioGroup className="space-y-1" value={locale} onValueChange={changeLanguage}>
          {languages.map((code) => (
            <DropdownMenuRadioItem
              key={code}
              value={code}
              textValue={t(`languages.${code}`)}
              className="group min-h-11 cursor-pointer gap-2.5 rounded-lg pl-2 focus:bg-muted focus-visible:inset-ring focus-visible:inset-ring-primary data-[state=checked]:bg-accent data-[state=checked]:font-medium data-[state=checked]:text-primary"
            >
              <span
                aria-hidden
                className="grid h-6 w-7 place-items-center rounded-md bg-muted text-xs font-semibold text-muted-foreground group-data-[state=checked]:bg-primary group-data-[state=checked]:text-primary-foreground"
              >
                {code.toUpperCase()}
              </span>
              {t(`languages.${code}`)}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
