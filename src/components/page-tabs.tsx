"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";
import { Tabs } from "radix-ui";
import { NewsDot } from "@/components/shared/display/news-dot";
import { useNews } from "@/hooks/use-news";

interface PageTabsProps {
  label: string;
  // `waiting` is never shown as a number; it only decides the red dot.
  tabs: { value: string; label: string; waiting?: number }[];
  value: string;
  onChange: (value: string) => void;
  // Record the tabs belong to, e.g. the project code, so each record keeps its own marks.
  scope?: string;
  // Stays above the tabs because it applies to all of them.
  header?: ReactNode;
  // Sits on the tab row, e.g. the search box of a list.
  actions?: ReactNode;
  children: ReactNode;
}

export function PageTabs({ label, tabs, value, onChange, scope = "", header, actions, children }: PageTabsProps) {
  const pathname = usePathname();
  const keyOf = (tab: string) => [pathname, scope, tab].join("|");
  const news = useNews(
    tabs.filter((tab) => tab.waiting !== undefined).map((tab) => ({ key: keyOf(tab.value), count: tab.waiting, viewing: tab.value === value })),
  );

  return (
    <Tabs.Root value={value} onValueChange={onChange} className="flex min-w-0 shrink-0 flex-col gap-4 lg:gap-5">
      {header && <div className="@container min-w-0">{header}</div>}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Tabs.List aria-label={label} className="flex max-w-full gap-1 overflow-x-auto rounded-lg bg-muted p-1 whitespace-nowrap [scrollbar-width:none]">
          {tabs.map((tab) => (
            <Tabs.Trigger
              key={tab.value}
              value={tab.value}
              className="flex h-8 shrink-0 cursor-pointer items-center gap-2 rounded-md px-3 font-medium text-ink-secondary transition-colors hover:text-primary focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring data-[state=active]:bg-card data-[state=active]:text-primary data-[state=active]:shadow-sm"
            >
              {tab.label}
              {news.has(keyOf(tab.value)) && <NewsDot />}
            </Tabs.Trigger>
          ))}
        </Tabs.List>
        {actions}
      </div>
      <Tabs.Content value={value} className="flex min-w-0 flex-col gap-4 outline-none lg:gap-5">
        {children}
      </Tabs.Content>
    </Tabs.Root>
  );
}
