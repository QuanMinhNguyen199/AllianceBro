"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { PanelLeftOpen } from "lucide-react";
import { AppSidebar, useQueueNews, type SidebarProps } from "@/components/app-sidebar";
import { NewsDot } from "@/components/shared/display/news-dot";
import { cn } from "@/lib/utils";

const OPEN_DELAY = 120;
const CLOSE_DELAY = 220;

// Icon rail left by a collapsed sidebar. Hovering lifts the full menu above the page; the button pins it back.
export function CollapsedSidebar({ onPin, autoFocus, ...menu }: Omit<SidebarProps, "onClose" | "onNavigate" | "variant"> & { onPin: () => void; autoFocus?: boolean }) {
  const t = useTranslations();
  const [peek, setPeek] = useState(false);
  const panel = useRef<HTMLDivElement>(null);
  const timer = useRef<number>(undefined);
  const news = useQueueNews(menu.groups, menu.activeHref);

  function schedule(next: boolean) {
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      // An open account menu lives outside the panel; wait for it to close.
      if (!next && panel.current?.querySelector("[aria-expanded=true]")) return schedule(false);
      setPeek(next);
    }, next ? OPEN_DELAY : CLOSE_DELAY);
  }
  useEffect(() => () => window.clearTimeout(timer.current), []);

  useEffect(() => {
    if (!peek) return;
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") setPeek(false); };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [peek]);

  return (
    <div className="hidden h-full w-14 shrink-0 lg:block print:hidden" onPointerEnter={(event) => { if (event.pointerType === "mouse") schedule(true); }} onPointerLeave={(event) => { if (event.pointerType === "mouse") schedule(false); }}>
      <div className="flex h-full flex-col items-center bg-sidebar text-sidebar-foreground">
        <div className="grid h-header shrink-0 place-items-center">
          <button
            type="button"
            autoFocus={autoFocus}
            aria-label={t("menu.open")}
            aria-expanded={false}
            onClick={onPin}
            className="grid size-9 cursor-pointer place-items-center rounded-lg text-sidebar-muted transition-[translate,box-shadow,background-color] duration-100 hover:bg-sidebar-accent hover:text-white hover:shadow-lg focus-visible:outline-2 focus-visible:outline-sidebar-ring active:translate-y-0 motion-safe:hover:-translate-y-0.5"
          >
            <PanelLeftOpen aria-hidden className="size-5" />
          </button>
        </div>
        <nav aria-label={t("menu.main")} className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto py-2 [scrollbar-width:none]">
          {menu.groups.map((group) => (
            <ul key={group.label ?? "daily"} className="not-first:border-t not-first:border-sidebar-border not-first:pt-2">
              {group.items.map(({ href, label, icon: Icon }) => (
                <li key={href}>
                  <Link
                    href={href}
                    aria-label={t(`nav.${label}`)}
                    aria-current={href === menu.activeHref ? "page" : undefined}
                    className={cn(
                      "relative grid h-nav-row w-10 place-items-center rounded-lg text-sidebar-muted hover:text-white focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-sidebar-ring",
                      href === menu.activeHref && "bg-sidebar-accent text-white",
                    )}
                  >
                    <Icon aria-hidden className="size-4" />
                    {news.has(href) && <NewsDot className="absolute top-1.5 right-2" />}
                  </Link>
                </li>
              ))}
            </ul>
          ))}
        </nav>
      </div>
      <div
        ref={panel}
        inert={!peek}
        className={cn(
          "fixed inset-y-2 left-2 z-40 w-sidebar overflow-hidden rounded-xl shadow-2xl ring-1 ring-sidebar-border transition-[translate,opacity] ease-[cubic-bezier(0.2,0,0,1)] motion-reduce:transition-none",
          peek ? "duration-200" : "-translate-x-[calc(100%+1rem)] opacity-0 duration-150",
        )}
      >
        <AppSidebar {...menu} variant="peek" onClose={onPin} />
      </div>
    </div>
  );
}
