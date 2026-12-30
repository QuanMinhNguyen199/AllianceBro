"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";
import { Tabs } from "@mantine/core";
import { TabList } from "@/components/shared/interaction/tab-list";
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
  // Search and filters of the open tab, on their own row right above its content.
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
    <Tabs value={value} onChange={(next) => { if (next) onChange(next); }} className="flex min-w-0 shrink-0 flex-col gap-4 lg:gap-5">
      {header && <div className="@container min-w-0">{header}</div>}
      <div className="flex min-w-0 flex-col gap-4">
        <TabList value={value} aria-label={label} className="self-start">
          {tabs.map((tab) => (
            <Tabs.Tab key={tab.value} value={tab.value} rightSection={news.has(keyOf(tab.value)) && <NewsDot />}>
              {tab.label}
            </Tabs.Tab>
          ))}
        </TabList>
        {actions}
      </div>
      <Tabs.Panel value={value} className="flex min-w-0 flex-col gap-4 outline-none lg:gap-5">
        {children}
      </Tabs.Panel>
    </Tabs>
  );
}
