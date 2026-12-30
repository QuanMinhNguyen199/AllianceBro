"use client";

import { useEffect, useId, useRef } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { House, PanelLeftClose, PanelLeftOpen, X } from "lucide-react";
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
  // The whole app runs on sample data; said once, here.
  demo: boolean;
  activeHref?: string;
  // "peek" floats above the page while the sidebar is collapsed; "drawer" is the small-screen menu.
  variant?: "pinned" | "peek" | "drawer";
  // Set in the drawer, where opening a page also closes the menu.
  onNavigate?: () => void;
  // The corner button: collapses, pins or closes, depending on the variant.
  onClose: () => void;
  autoFocus?: boolean;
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

  return (
    <Link
      href={item.href}
      onNavigate={onNavigate}
      aria-current={active ? "page" : undefined}
      className={cn(
        "relative flex h-nav-row items-center gap-3 rounded-lg px-3 whitespace-nowrap hover:bg-sidebar-accent/60 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-sidebar-ring",
        active && "bg-sidebar-accent font-semibold text-sidebar-accent-foreground before:absolute before:inset-y-2 before:left-0 before:w-[3px] before:rounded-full before:bg-sidebar-marker hover:bg-sidebar-accent",
      )}
    >
      <Icon aria-hidden className={cn("size-4 shrink-0", active ? "text-white" : "text-sidebar-muted")} />
      <span className="min-w-0 truncate">{t(item.label)}</span>
      {isNew && <NewsDot className="ml-auto" />}
    </Link>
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

export function AppSidebar({ me, groups, demo, activeHref, variant = "pinned", onNavigate, onClose, autoFocus }: SidebarProps) {
  const t = useTranslations("menu");
  const news = useQueueNews(groups, activeHref);
  const nav = useRef<HTMLElement>(null);

  // On short screens the open page may sit below the fold of the menu.
  // Braces matter: scrollIntoView returns a promise in new browsers and React would call it as a cleanup.
  useEffect(() => {
    nav.current?.querySelector("[aria-current=page]")?.scrollIntoView({ block: "nearest" });
  }, [activeHref]);

  const label = t({ pinned: "collapse", peek: "pin", drawer: "close" }[variant] as "collapse" | "pin" | "close");
  const CloseIcon = { pinned: PanelLeftClose, peek: PanelLeftOpen, drawer: X }[variant];

  return (
    <div className="flex h-full min-h-0 flex-col bg-sidebar text-sidebar-foreground">
      <div className="flex h-header shrink-0 items-center gap-2.5 pr-2 pl-5 text-card-title font-semibold text-white">
        <House className="size-5" aria-hidden />
        <span>PPM</span>
        <span className="flex-1">{demo && <span className="rounded-md bg-sidebar-accent px-2 py-0.5 text-sm font-medium whitespace-nowrap text-sidebar-marker">{t("sample")}</span>}</span>
        <button
          type="button"
          autoFocus={autoFocus}
          aria-label={label}
          title={label}
          onClick={onClose}
          className="grid size-9 cursor-pointer place-items-center rounded-lg text-sidebar-muted transition-[translate,box-shadow,background-color] duration-100 hover:bg-sidebar-accent hover:text-white hover:shadow-lg active:translate-y-0 motion-safe:hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-sidebar-ring"
        >
          <CloseIcon aria-hidden className="size-5" />
        </button>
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
