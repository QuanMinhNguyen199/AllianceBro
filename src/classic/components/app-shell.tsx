"use client";

import { useTranslations } from "@/classic/i18n";
import { useEffect, useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { useSession } from "next-auth/react";
import { CaseBreadcrumb } from "@/classic/features/business-cases/case-breadcrumb";
import { HeaderTabsHost } from "@/classic/components/header-tabs";
import { AppHeader } from "@/classic/components/app-header";
import { AppSidebar, MobileNavigation } from "@/classic/components/app-sidebar";
import { NoAccess } from "@/classic/components/no-access";
import { Button } from "@/classic/components/ui/button";
import { handleUnauthorizedLogout, PpmApiError } from "@/lib/api";
import { useMe } from "@/lib/me";
import { cn } from "@/lib/utils";
import { getActiveItem, getMenu } from "@/classic/lib/nav";

export function AppShell({ children }: { children: ReactNode }) {
  const t = useTranslations();
  const { data: session } = useSession();
  const { data: me, error, isPending, isFetching, refetch } = useMe();
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const [tabsHost, setTabsHost] = useState<HTMLDivElement | null>(null);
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

  const items = getMenu(me);
  const isCase = pathname.startsWith("/business-cases/");
  const active = getActiveItem(items, isCase ? "/demands" : pathname);
  const navigation = {
    items,
    activeHref: active?.href,
  };

  return (
    <div className="flex h-dvh min-w-0 overflow-hidden print:h-auto print:overflow-visible print:[&>aside]:hidden print:[&>div>header]:hidden">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:z-30 focus:bg-card focus:p-3"
      >
        {t("common.skip")}
      </a>
      <aside className={cn("hidden shrink-0 overflow-hidden border-r border-sidebar-border lg:block motion-safe:transition-[width] motion-safe:duration-250 motion-safe:ease-[cubic-bezier(0.2,0,0,1)]", collapsed ? "w-sidebar-collapsed" : "w-sidebar")}>
        <AppSidebar {...navigation} collapsed={collapsed} onToggle={() => setCollapsed((value) => !value)} />
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <AppHeader
          me={me}
          tabsRef={setTabsHost}
          title={isCase ? <CaseBreadcrumb /> : active ? t(`nav.${active.label}`) : undefined}
          navigation={<MobileNavigation key={pathname} {...navigation} />}
        />
        <main id="main-content" tabIndex={-1} className="flex min-h-0 flex-1 flex-col overflow-auto bg-workspace p-page print:block print:overflow-visible print:bg-white print:p-0">
          <HeaderTabsHost.Provider value={tabsHost}>
            {items.length > 0 ? children : <NoAccess />}
          </HeaderTabsHost.Provider>
        </main>
      </div>
    </div>
  );
}
