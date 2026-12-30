"use client";

import { useTranslations } from "next-intl";
import { useEffect, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { useSession } from "next-auth/react";
import { AppTopbar } from "@/components/app-topbar";
import { NavPendingProvider, useNavPending } from "@/components/nav-pending";
import { NoAccess } from "@/components/no-access";
import { PageSkeleton } from "@/components/shared/feedback/page-skeleton";
import { Button } from "@mantine/core";
import { handleUnauthorizedLogout, PpmApiError } from "@/lib/api";
import { useSteadyScroll } from "@/hooks/use-steady-scroll";
import { useStored } from "@/hooks/use-stored";
import { cn } from "@/lib/utils";
import { useMe } from "@/lib/me";
import { getActiveItem, getMenuGroups } from "@/lib/nav";
import { DesktopSidebar } from "@/components/desktop-sidebar";
import { handleCardClick } from "@/components/shared/interaction/card-click";

export function AppShell({ children }: { children: ReactNode }) {
  const t = useTranslations();
  const { data: session } = useSession();
  const { data: me, error, isPending, isFetching, refetch } = useMe();
  const pathname = usePathname();
  const [stripRef, steadyScroll] = useSteadyScroll(pathname);
  const { target, slow, report } = useNavPending(pathname);
  const [sidebar, storeSidebar] = useStored("ppm:sidebar");
  const sidebarOpen = sidebar !== "collapsed";
  const sessionError = session?.error;

  useEffect(() => {
    if (sessionError === "RefreshAccessTokenError") void handleUnauthorizedLogout();
  }, [sessionError]);

  if (isPending) {
    return (
      <div className="flex h-dvh min-w-0 max-lg:flex-col">
        <div aria-hidden className={cn("h-header shrink-0 bg-sidebar lg:h-auto", sidebarOpen && "lg:w-sidebar")} />
        <div className="min-w-0 flex-1 overflow-hidden bg-workspace p-page"><PageSkeleton /></div>
      </div>
    );
  }

  if (!me) {
    const logout = (
      <Button variant="default" onClick={() => void handleUnauthorizedLogout()}>
        {t("common.logout")}
      </Button>
    );
    if (error instanceof PpmApiError && error.status === 403) {
      return (
        <div className="m-auto flex flex-col items-center">
          <NoAccess />
          {logout}
        </div>
      );
    }
    return (
      <div role="alert" className="m-auto flex flex-col items-center gap-3 p-6">
        <p>{t("common.error")}</p>
        <Button onClick={() => void refetch()} disabled={isFetching}>
          {t("common.retry")}
        </Button>
        {logout}
      </div>
    );
  }

  const groups = getMenuGroups(me);
  const items = groups.flatMap((group) => group.items);
  // The menu follows the click at once, before the page is here.
  const shownPath = target?.split(/[?#]/)[0] ?? pathname;
  const active = getActiveItem(items, shownPath.startsWith("/business-cases/") ? "/demands" : shownPath);
  const group = groups.find((entry) => entry.items.some((item) => item === active));
  const title = active && [group?.label, active.label].filter((label) => label !== undefined).map((label) => t(`nav.${label}`)).join(" · ");
  const menu = { me, groups, activeHref: active?.href };

  return (
    <NavPendingProvider value={report}>
    <div className="flex h-dvh min-w-0 overflow-hidden print:block print:h-auto print:overflow-visible">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-card focus:p-3"
      >
        {t("common.skip")}
      </a>
      <DesktopSidebar {...menu} open={sidebarOpen} onToggle={(open) => storeSidebar(open ? "open" : "collapsed")} />
      {/* The left gutter keeps the floating menu button off the page content, also while it scrolls. */}
      <div className={cn("flex min-w-0 flex-1 flex-col bg-workspace", !sidebarOpen && "lg:pl-6 print:pl-0")}>
        <AppTopbar key={pathname} {...menu} title={title} />
        <main id="main-content" tabIndex={-1} {...steadyScroll} onClick={handleCardClick} onAuxClick={handleCardClick} className="relative flex min-h-0 flex-1 flex-col overflow-auto [scrollbar-gutter:stable] bg-workspace p-page outline-none print:block print:overflow-visible print:p-0">
          {target && slow && <div data-page-skeleton><PageSkeleton href={target} /></div>}
          {/* Hidden, not removed: the link that was clicked may live in the page. */}
          <div data-page className={target && slow ? "hidden" : "contents"}>
            {items.length > 0 ? children : <NoAccess />}
          </div>
          <div ref={stripRef} aria-hidden className="pointer-events-none absolute top-0 left-0 w-px print:hidden" />
        </main>
      </div>
    </div>
    </NavPendingProvider>
  );
}
