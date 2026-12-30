"use client";

import { useEffect, useId, useRef, useState, type Ref } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { NavLink } from "@mantine/core";
import { IconAction } from "@/components/shared/interaction/icon-action";
import { useTranslations } from "next-intl";
import { House, PanelLeft, X } from "lucide-react";
import { useNavReport } from "@/components/nav-pending";
import { AccountMenu } from "@/components/account-menu";
import { queues } from "@/features/my-actions/model";
import { useMyActions } from "@/features/my-actions/provider";
import type { Me } from "@/lib/me";
import type { NavGroup, NavItem } from "@/lib/nav";
import { cn } from "@/lib/utils";
import { UiSwitch } from "@/ui-version/ui-switch";
import { useNews } from "@/hooks/use-news";
import { NewsDot } from "@/components/shared/display/news-dot";

export interface SidebarProps {
  me: Me;
  groups: NavGroup[];
  activeHref?: string;
  // "peek" floats above the page while the sidebar is collapsed; "drawer" is the small-screen menu.
  variant?: "pinned" | "peek" | "drawer";
  // Set in the drawer, where opening a page also closes the menu.
  onNavigate?: () => void;
  // The corner button: collapses, pins or closes, depending on the variant.
  onClose: () => void;
  closeRef?: Ref<HTMLButtonElement>;
}

// Menu links whose queue received something since the user last opened it.
export function useQueueNews(groups: NavGroup[], activeHref?: string) {
  const actions = useMyActions();
  return useNews(
    groups.flatMap(({ items }) => items).flatMap(({ href, label }) => {
      const queue = queues.find((key) => key === label);
      return queue ? [{ key: href, count: actions?.countsReady ? actions.counts[queue] ?? 0 : undefined, viewing: href === activeHref }] : [];
    }),
  );
}

function MenuEntry({ item, active, isNew, onNavigate }: { item: NavItem; active: boolean; isNew: boolean; onNavigate?: () => void }) {
  const t = useTranslations("nav");
  const Icon = item.icon;
  const pathname = usePathname();
  const report = useNavReport();
  // Pointing at an entry fetches its page, so most clicks open it without a wait.
  const [near, setNear] = useState(false);

  return (
    <NavLink
      component={Link}
      href={item.href}
      prefetch={near ? true : undefined}
      onPointerEnter={() => setNear(true)}
      onFocus={() => setNear(true)}
      onNavigate={() => {
        // Not from the link itself: the small-screen menu closes and takes its links with it.
        if (item.href !== pathname) report(item.href);
        onNavigate?.();
      }}
      active={active}
      aria-current={active ? "page" : undefined}
      label={t(item.label)}
      leftSection={<Icon aria-hidden className={cn("size-4", active ? "text-white" : "text-sidebar-muted")} />}
      rightSection={isNew && <NewsDot />}
      className={cn(
        "relative h-nav-row gap-3 rounded-lg px-3 py-0 whitespace-nowrap text-sidebar-foreground hover:bg-sidebar-accent/60 focus-visible:-outline-offset-2 focus-visible:outline-sidebar-ring",
        active && "bg-sidebar-accent font-semibold text-sidebar-accent-foreground before:absolute before:inset-y-2 before:left-0 before:w-[3px] before:rounded-full before:bg-sidebar-marker hover:bg-sidebar-accent",
      )}
    />
  );
}

function MenuGroup({ group, activeHref, news, onNavigate }: { group: NavGroup; news: Set<string> } & Pick<SidebarProps, "activeHref" | "onNavigate">) {
  const t = useTranslations("nav");
  const id = useId();
  return (
    <div>
      {group.label && <h2 id={id} className="px-3 pb-1 text-sm font-medium text-sidebar-muted">{t(group.label)}</h2>}
      <ul aria-labelledby={group.label && id}>
        {group.items.map((item) => (
          <li key={item.href}><MenuEntry item={item} active={item.href === activeHref} isNew={news.has(item.href)} onNavigate={onNavigate} /></li>
        ))}
      </ul>
    </div>
  );
}

export function AppSidebar({ me, groups, activeHref, variant = "pinned", onNavigate, onClose, closeRef }: SidebarProps) {
  const t = useTranslations("menu");
  const news = useQueueNews(groups, activeHref);
  const nav = useRef<HTMLElement>(null);

  // On short screens the open page may sit below the fold of the menu.
  // Braces matter: scrollIntoView returns a promise in new browsers and React would call it as a cleanup.
  useEffect(() => {
    nav.current?.querySelector("[aria-current=page]")?.scrollIntoView({ block: "nearest" });
  }, [activeHref]);

  const label = t({ pinned: "collapse", peek: "pin", drawer: "close" }[variant] as "collapse" | "pin" | "close");
  const CloseIcon = variant === "drawer" ? X : PanelLeft;

  return (
    <div className="flex h-full min-h-0 flex-col bg-sidebar text-sidebar-foreground">
      <div className="flex h-header shrink-0 items-center gap-2.5 pr-2 pl-5 text-card-title font-semibold text-white">
        <House className="size-5" aria-hidden />
        <span className="flex-1">PPM</span>
        <IconAction
          size="md"
          ref={closeRef}
          label={label}
          onClick={onClose}
          className="rounded-full text-sidebar-muted [transition:translate_150ms_ease-out,scale_100ms_ease-out,box-shadow_150ms_ease-out,background-color_150ms_ease-out] hover:bg-sidebar-accent hover:text-white hover:shadow-md active:translate-y-0 active:scale-94 motion-safe:hover:-translate-y-px motion-reduce:[transition:none] focus-visible:outline-sidebar-ring"
        >
          <CloseIcon aria-hidden className="size-5" />
        </IconAction>
      </div>
      <nav ref={nav} aria-label={t("main")} className="min-h-0 flex-1 space-y-4 overflow-y-auto px-2 py-2 [scrollbar-color:var(--sidebar-accent)_transparent] [scrollbar-width:thin]">
        {groups.map((group) => (
          <MenuGroup key={group.label ?? "daily"} group={group} news={news} activeHref={activeHref} onNavigate={onNavigate} />
        ))}
      </nav>
      <div className="shrink-0 space-y-2 border-t border-sidebar-border p-2">
        <UiSwitch
          current="new"
          className="flex border-sidebar-border bg-transparent [&_button]:text-sidebar-foreground [&_button:hover]:text-white [&_button]:focus-visible:outline-sidebar-ring [&_button[aria-pressed=true]]:bg-white [&_button[aria-pressed=true]]:text-primary"
        />
        <AccountMenu me={me} />
      </div>
    </div>
  );
}
