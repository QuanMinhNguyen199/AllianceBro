"use client";

import { useTranslations } from "@/classic/i18n";
import { useEffect, useId, useState } from "react";
import Link from "next/link";
import { ChevronDown, House, Menu, PanelLeftClose, PanelLeftOpen, X } from "lucide-react";
import { Dialog } from "radix-ui";
import { Button } from "@/classic/components/ui/button";
import { NAV_GROUPS, type NavGroup, type NavItem } from "@/classic/lib/nav";
import { queues } from "@/features/my-actions/model";
import { useMyActions } from "@/classic/features/my-actions/provider";
import { cn } from "@/lib/utils";

interface NavigationProps {
  items: NavItem[];
  activeHref?: string;
}

interface SidebarProps extends NavigationProps {
  collapsed: boolean;
  onToggle: () => void;
  onNavigate?: () => void;
}

const parentClass =
  "flex min-h-10 w-full items-center gap-3 overflow-hidden rounded-lg px-3 py-2 text-left text-[13px] font-medium tracking-[0.02em] whitespace-nowrap uppercase focus-visible:outline-2 focus-visible:outline-ring";

function MenuEntry({ item, items, activeHref, onNavigate, collapsed, icon: Icon }: NavigationProps & {
  item: NavItem;
  onNavigate?: () => void;
  collapsed?: boolean;
  icon?: NavGroup["icon"];
}) {
  const t = useTranslations();
  const actions = useMyActions();
  const queue = queues.find((key) => key === item.label);
  const count = queue && actions?.counts[queue];
  const { href, permission } = item;
  const label = t(`nav.${item.label}`);
  const enabled = items.some((entry) => entry.href === href);
  const active = enabled && activeHref === href;
  const className = cn(
    "relative",
    Icon ? parentClass : "flex items-center gap-2 min-h-nav-row rounded-md py-2 pr-2 pl-10 text-[13px] leading-5 focus-visible:-outline-offset-2 focus-visible:outline-2 focus-visible:outline-ring",
    enabled ? "hover:bg-row-hover" : "cursor-not-allowed text-muted-foreground",
    active && "bg-sidebar-accent font-semibold text-sidebar-accent-foreground",
  );
  const content = (
    <>
      {Icon ? (
        <Icon aria-hidden className="size-4 shrink-0" />
      ) : (
        <span
          aria-hidden
          className={cn("absolute top-4 left-5 size-1 rounded-full", active ? "bg-current" : "bg-current/50")}
        />
      )}
      <span className={collapsed ? "sr-only" : undefined}>{label}</span>
      {!!count && <span className="ml-auto shrink-0 rounded-full bg-primary px-1.5 text-caption font-semibold leading-5 text-primary-foreground">{count}</span>}
    </>
  );

  if (!enabled) {
    const reason = permission ? t("menu.unavailable") : t("menu.planned");
    return (
      <span role="link" aria-disabled="true" title={`${label} · ${reason}`} className={className}>
        {content}
        <span className="sr-only">{reason}</span>
      </span>
    );
  }

  return (
    <Link
      href={href}
      onNavigate={onNavigate}
      aria-current={active ? "page" : undefined}
      title={collapsed ? label : undefined}
      className={className}
    >
      {content}
    </Link>
  );
}

function SidebarGroup({ group, collapsed, onToggle, ...navigation }: SidebarProps & { group: NavGroup }) {
  const t = useTranslations();
  const id = useId();
  const { icon: Icon, items } = group;
  const label = t(`nav.${group.label}`);
  const active = items.some((item) => item.href === navigation.activeHref);
  const [open, setOpen] = useState(active);
  const expanded = !collapsed && open;

  if (items.length === 1) {
    return <MenuEntry {...navigation} item={items[0]} icon={Icon} collapsed={collapsed} />;
  }

  function toggleGroup() {
    if (collapsed) {
      setOpen(true);
      onToggle();
    } else {
      setOpen((value) => !value);
    }
  }

  return (
    <>
      <button
        type="button"
        aria-controls={id}
        aria-expanded={expanded}
        onClick={toggleGroup}
        title={collapsed ? label : undefined}
        className={cn(
          parentClass,
          "cursor-pointer hover:bg-row-hover",
          active || expanded ? "text-primary" : "text-muted-foreground",
          active && !expanded && "bg-sidebar-accent",
        )}
      >
        <Icon className="size-4 shrink-0" aria-hidden />
        <span className={cn("flex-1 motion-safe:transition-opacity", collapsed ? "opacity-0" : "opacity-100")}>
          {label}
        </span>
        <ChevronDown
          aria-hidden
          className={cn(
            "size-4 shrink-0 motion-safe:transition-transform motion-safe:duration-200",
            expanded && "rotate-180",
            collapsed && "invisible",
          )}
        />
      </button>
      <div
        id={id}
        inert={!expanded}
        className={cn(
          "grid motion-safe:transition-[grid-template-rows,opacity] motion-safe:duration-200 motion-safe:ease-out",
          expanded ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0",
        )}
      >
        <ul aria-label={label} className="min-h-0 space-y-1 overflow-hidden">
          {items.map((item) => (
            <li key={item.href}>
              <MenuEntry {...navigation} item={item} />
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}

export function AppSidebar({ items, activeHref, collapsed, onToggle, onNavigate }: SidebarProps) {
  const t = useTranslations();
  const toggleLabel = onNavigate ? t("menu.close") : collapsed ? t("menu.expand") : t("menu.collapse");
  const ToggleIcon = onNavigate ? X : collapsed ? PanelLeftOpen : PanelLeftClose;

  return (
    <div className="flex h-full min-h-0 flex-col bg-sidebar text-sidebar-foreground">
      <div className="relative flex h-header shrink-0 items-center justify-end px-4">
        <span
          aria-hidden={collapsed}
          className={cn(
            "pointer-events-none absolute left-4 flex items-center gap-2 font-semibold text-foreground motion-safe:transition-opacity",
            collapsed ? "opacity-0 duration-75" : "duration-150 motion-safe:delay-75",
          )}
        >
          <span className="grid size-8 place-items-center rounded-lg bg-primary text-primary-foreground">
            <House className="size-4" aria-hidden />
          </span>
          PPM
        </span>
        <Button variant="ghost" size="icon" aria-label={toggleLabel} title={toggleLabel} onClick={onToggle}>
          <ToggleIcon aria-hidden className="size-5" />
        </Button>
      </div>
      <nav aria-label={t("menu.main")} className="min-h-0 flex-1 overflow-x-hidden overflow-y-auto px-3 py-3 [scrollbar-width:thin]">
        <ul className="space-y-1">
          {NAV_GROUPS.map((group) => (
            <li key={group.label}>
              <SidebarGroup
                key={group.items.some((entry) => entry.href === activeHref) ? "active" : "idle"}
                group={group}
                items={items}
                activeHref={activeHref}
                collapsed={collapsed}
                onToggle={onToggle}
                onNavigate={onNavigate}
              />
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}

export function MobileNavigation(props: NavigationProps) {
  const t = useTranslations();
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);

  useEffect(() => {
    if (!open) return;
    const desktop = window.matchMedia("(min-width: 64rem)");
    const handleResize = () => { if (desktop.matches) setOpen(false); };
    desktop.addEventListener("change", handleResize);
    return () => desktop.removeEventListener("change", handleResize);
  }, [open]);

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger asChild>
        <Button variant="ghost" size="icon" className="lg:hidden" aria-label={t("menu.open")}>
          <Menu className="size-5" aria-hidden />
        </Button>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-black/30 motion-safe:data-[state=open]:animate-in motion-safe:data-[state=open]:fade-in motion-safe:data-[state=closed]:animate-out motion-safe:data-[state=closed]:fade-out" />
        <Dialog.Content className="fixed inset-y-0 left-0 z-50 w-sidebar max-w-full motion-safe:data-[state=open]:animate-in motion-safe:data-[state=open]:slide-in-from-left motion-safe:data-[state=open]:duration-250 motion-safe:data-[state=open]:ease-out motion-safe:data-[state=closed]:animate-out motion-safe:data-[state=closed]:slide-out-to-left motion-safe:data-[state=closed]:duration-150 motion-safe:data-[state=closed]:ease-in" aria-describedby={undefined}>
          <Dialog.Title className="sr-only">{t("menu.title")}</Dialog.Title>
          <AppSidebar {...props} collapsed={false} onToggle={close} onNavigate={close} />
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
