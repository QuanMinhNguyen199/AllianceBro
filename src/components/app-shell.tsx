"use client";

import { useTranslations } from "next-intl";
import { useEffect, useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { useSession } from "next-auth/react";
import { AppSidebar } from "@/components/app-sidebar";
import { AppTopbar } from "@/components/app-topbar";
import { NoAccess } from "@/components/no-access";
import { Button } from "@/components/ui/button";
import { handleUnauthorizedLogout, PpmApiError } from "@/lib/api";
import { useStored } from "@/hooks/use-stored";
import { useMe } from "@/lib/me";
import { getActiveItem, getMenuGroups } from "@/lib/nav";
import { CollapsedSidebar } from "@/components/collapsed-sidebar";

export function AppShell({ children, demo = false }: { children: ReactNode; demo?: boolean }) {
  const t = useTranslations();
  const { data: session } = useSession();
  const { data: me, error, isPending, isFetching, refetch } = useMe();
  const pathname = usePathname();
  const [sidebar, storeSidebar] = useStored("ppm:sidebar");
  const sidebarOpen = sidebar !== "collapsed";
  // The toggle moves between two places, so focus follows it once the user has used it.
  const [toggled, setToggled] = useState(false);
  const sessionError = session?.error;

  useEffect(() => {
    if (sessionError === "RefreshAccessTokenError") void handleUnauthorizedLogout();
  }, [sessionError]);

  if (isPending) {
    return (
      <div role="status" aria-label={t("common.loading")} className="flex flex-1 animate-pulse flex-col gap-4 p-4">
        <div className="h-10 rounded-md bg-muted" />
        <div className="flex-1 rounded-md bg-muted" />
      </div>
    );
  }

  if (!me) {
    const logout = (
      <Button variant="outline" onClick={() => void handleUnauthorizedLogout()}>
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
  const active = getActiveItem(items, pathname.startsWith("/business-cases/") ? "/demands" : pathname);
  const group = groups.find((entry) => entry.items.some((item) => item === active));
  const title = active && [group?.label, active.label].filter((label) => label !== undefined).map((label) => t(`nav.${label}`)).join(" · ");
  const toggle = (open: boolean) => () => {
    storeSidebar(open ? "open" : "collapsed");
    setToggled(true);
  };
  const menu = { me, groups, demo, activeHref: active?.href };

  return (
    <div className="flex h-dvh min-w-0 overflow-hidden print:block print:h-auto print:overflow-visible">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:z-30 focus:bg-card focus:p-3"
      >
        {t("common.skip")}
      </a>
      {sidebarOpen ? (
        <aside className="hidden w-sidebar shrink-0 lg:block print:hidden">
          <AppSidebar {...menu} onClose={toggle(false)} autoFocus={toggled} />
        </aside>
      ) : (
        <CollapsedSidebar {...menu} onPin={toggle(true)} autoFocus={toggled} />
      )}
      <div className="flex min-w-0 flex-1 flex-col">
        <AppTopbar key={pathname} {...menu} title={title} />
        <main id="main-content" tabIndex={-1} className="relative flex min-h-0 flex-1 flex-col overflow-auto bg-workspace p-page outline-none print:block print:overflow-visible print:p-0">
          {items.length > 0 ? children : <NoAccess />}
        </main>
      </div>
    </div>
  );
}
