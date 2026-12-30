"use client";

import { useEffect, useId, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { PanelLeft } from "lucide-react";
import { AppSidebar, useQueueNews, type SidebarProps } from "@/components/app-sidebar";
import { IconAction } from "@/components/shared/interaction/icon-action";
import { NewsDot } from "@/components/shared/display/news-dot";
import { cn } from "@/lib/utils";

const OPEN_DELAY = 120;
const CLOSE_DELAY = 240;

interface DesktopSidebarProps extends Pick<SidebarProps, "me" | "groups" | "activeHref"> {
  open: boolean;
  onToggle: (open: boolean) => void;
}

// Collapsed, the sidebar leaves only a floating button; hovering it slides the menu over the page, clicking pins it.
export function DesktopSidebar({ open, onToggle, ...menu }: DesktopSidebarProps) {
  const t = useTranslations("menu");
  const id = useId();
  const [hovered, setHovered] = useState(false);
  const peek = !open && hovered;
  const panel = useRef<HTMLDivElement>(null);
  const openButton = useRef<HTMLButtonElement>(null);
  const cornerButton = useRef<HTMLButtonElement>(null);
  const timer = useRef<number>(undefined);
  const toggled = useRef(false);
  const news = useQueueNews(menu.groups, menu.activeHref);

  function hide() {
    window.clearTimeout(timer.current);
    // The hidden panel is inert, so focus inside it would be lost.
    if (panel.current?.contains(document.activeElement)) openButton.current?.focus({ preventScroll: true });
    setHovered(false);
  }
  function schedule(next: boolean) {
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      if (next) return setHovered(true);
      // An open account menu lives outside the panel; wait for it to close.
      if (panel.current?.querySelector("[aria-expanded=true]")) return schedule(false);
      hide();
    }, next ? OPEN_DELAY : CLOSE_DELAY);
  }
  function toggle() {
    window.clearTimeout(timer.current);
    toggled.current = true;
    setHovered(false);
    onToggle(!open);
  }

  useEffect(() => () => window.clearTimeout(timer.current), []);

  // The toggle moves between two places, so focus follows it once the user has used it.
  useEffect(() => {
    if (!toggled.current) return;
    toggled.current = false;
    (open ? cornerButton : openButton).current?.focus({ preventScroll: true });
  }, [open]);

  useEffect(() => {
    if (!peek) return;
    const onKey = (event: KeyboardEvent) => {
      // Runs in the capture phase, before Escape closes an open account menu, so one press closes one layer.
      if (event.key === "Escape" && !panel.current?.querySelector("[aria-expanded=true]")) hide();
    };
    document.addEventListener("keydown", onKey, true);
    return () => document.removeEventListener("keydown", onKey, true);
  }, [peek]);

  return (
    <aside
      className={cn("relative z-40 hidden shrink-0 lg:block print:hidden", open ? "w-sidebar" : "w-0")}
      onPointerEnter={(event) => { if (event.pointerType === "mouse" && peek) window.clearTimeout(timer.current); }}
      onPointerLeave={(event) => { if (event.pointerType === "mouse" && !open) schedule(false); }}
    >
      <div
        ref={panel}
        id={id}
        inert={!open && !peek}
        className={cn(
          "absolute inset-y-0 left-0 w-sidebar motion-reduce:[transition:none]",
          !open && "shadow-[8px_0_32px_rgb(10_43_94/0.18)]",
          peek && "[transition:translate_220ms_cubic-bezier(0.2,0,0,1),opacity_120ms_ease-out]",
          !open && !peek && "invisible -translate-x-4 opacity-0 [transition:translate_160ms_cubic-bezier(0.3,0,0.8,0.15),opacity_120ms_ease-out,visibility_0s_160ms]",
        )}
      >
        <AppSidebar {...menu} variant={open ? "pinned" : "peek"} onClose={toggle} closeRef={cornerButton} />
      </div>
      {!open && (
        // Stays on top while peeking, unseen, so a click that lands after the menu slid in still pins it.
        <IconAction
          ref={openButton}
          size="sm"
          label={t("open")}
          tooltip={{ position: "right", disabled: peek }}
          aria-expanded={peek}
          aria-controls={id}
          onClick={toggle}
          onPointerEnter={(event) => { if (event.pointerType === "mouse") schedule(true); }}
          className={cn(
            "absolute top-3 left-2 overflow-visible rounded-lg bg-sidebar text-white shadow-sm [transition:translate_150ms_ease-out,scale_100ms_ease-out,box-shadow_150ms_ease-out,background-color_150ms_ease-out] hover:bg-sidebar-accent hover:shadow-md active:translate-y-0 active:scale-94 motion-safe:hover:-translate-y-px motion-reduce:[transition:none]",
            peek && "opacity-0 focus-visible:opacity-100",
          )}
        >
          <PanelLeft aria-hidden className="size-4" />
          {news.size > 0 && <NewsDot className="absolute -top-0.5 -right-0.5" />}
        </IconAction>
      )}
    </aside>
  );
}
