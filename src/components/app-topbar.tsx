"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { Menu } from "lucide-react";
import { Dialog } from "radix-ui";
import { AppSidebar, useQueueNews } from "@/components/app-sidebar";
import { Button } from "@/components/ui/button";
import type { Me } from "@/lib/me";
import type { NavGroup } from "@/lib/nav";
import { NewsDot } from "@/components/shared/display/news-dot";

interface TopbarProps {
  me: Me;
  groups: NavGroup[];
  demo: boolean;
  activeHref?: string;
  title?: string;
}

// Small screens only; from 64rem the sidebar names the page and there is no top bar.
export function AppTopbar({ title = "PPM", ...menu }: TopbarProps) {
  const t = useTranslations("menu");
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  const news = useQueueNews(menu.groups, menu.activeHref);

  useEffect(() => {
    if (!open) return;
    const desktop = window.matchMedia("(min-width: 64rem)");
    const handleResize = () => { if (desktop.matches) setOpen(false); };
    desktop.addEventListener("change", handleResize);
    return () => desktop.removeEventListener("change", handleResize);
  }, [open]);

  return (
    <header className="flex h-header shrink-0 items-center gap-2 bg-sidebar px-2 text-white lg:hidden print:hidden">
      <Dialog.Root open={open} onOpenChange={setOpen}>
        <Dialog.Trigger asChild>
          <Button variant="ghost" size="icon" className="relative size-10 hover:bg-sidebar-accent hover:text-white" aria-label={t("open")}>
            <Menu className="size-5" aria-hidden />
            {news.size > 0 && <NewsDot className="absolute top-2 right-2" />}
          </Button>
        </Dialog.Trigger>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-40 bg-black/40 motion-safe:data-[state=open]:animate-in motion-safe:data-[state=open]:fade-in motion-safe:data-[state=closed]:animate-out motion-safe:data-[state=closed]:fade-out" />
          <Dialog.Content aria-describedby={undefined} className="fixed inset-y-0 left-0 z-50 w-72 max-w-[85vw] motion-safe:data-[state=open]:animate-in motion-safe:data-[state=open]:slide-in-from-left motion-safe:data-[state=open]:duration-250 motion-safe:data-[state=open]:ease-out motion-safe:data-[state=closed]:animate-out motion-safe:data-[state=closed]:slide-out-to-left motion-safe:data-[state=closed]:duration-150 motion-safe:data-[state=closed]:ease-in">
            <Dialog.Title className="sr-only">{t("title")}</Dialog.Title>
            <AppSidebar {...menu} variant="drawer" onNavigate={close} onClose={close} />
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
      <span className="min-w-0 truncate text-card-title font-semibold">{title}</span>
    </header>
  );
}
