"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { Drawer } from "@mantine/core";
import { Menu } from "lucide-react";
import { AppSidebar, useQueueNews } from "@/components/app-sidebar";
import { IconAction } from "@/components/shared/interaction/icon-action";
import type { Me } from "@/lib/me";
import type { NavGroup } from "@/lib/nav";
import { NewsDot } from "@/components/shared/display/news-dot";

interface TopbarProps {
  me: Me;
  groups: NavGroup[];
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
      <IconAction size="lg" className="relative text-white hover:bg-sidebar-accent focus-visible:outline-sidebar-ring" label={t("open")} aria-haspopup="dialog" aria-expanded={open} onClick={() => setOpen(true)}>
        <Menu className="size-5" aria-hidden />
        {news.size > 0 && <NewsDot className="absolute top-2 right-2" />}
      </IconAction>
      <Drawer.Root opened={open} onClose={close} size="min(18rem, 85vw)" padding={0}>
        <Drawer.Overlay backgroundOpacity={0.4} />
        <Drawer.Content aria-label={t("title")}>
          <Drawer.Body className="h-full">
            <AppSidebar {...menu} variant="drawer" onNavigate={close} onClose={close} />
          </Drawer.Body>
        </Drawer.Content>
      </Drawer.Root>
      <span className="min-w-0 truncate text-card-title font-semibold">{title}</span>
    </header>
  );
}
