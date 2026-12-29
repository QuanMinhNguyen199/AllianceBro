"use client";

import { createContext, useContext, type ReactNode } from "react";
import { createPortal } from "react-dom";
import type { LucideIcon } from "lucide-react";
import { Tabs } from "radix-ui";

export const HeaderTabsHost = createContext<HTMLDivElement | null>(null);

interface HeaderTabsProps {
  label: string;
  tabs: { value: string; label: string; icon: LucideIcon; count?: number }[];
  value: string;
  onChange: (value: string) => void;
  children: ReactNode;
}

export function HeaderTabs({ label, tabs, value, onChange, children }: HeaderTabsProps) {
  const host = useContext(HeaderTabsHost);

  return (
    <Tabs.Root value={value} onValueChange={onChange} className="min-w-0 shrink-0">
      {host && createPortal(
        <Tabs.List aria-label={label} className="flex h-full gap-3 overflow-x-auto whitespace-nowrap sm:gap-6">
          {tabs.map(({ value, icon: Icon, label, count }) => (
            <Tabs.Trigger
              key={value}
              value={value}
              className="group flex shrink-0 cursor-pointer items-center gap-1.5 border-b-2 border-transparent text-sm font-medium text-ink-secondary hover:text-primary focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring data-[state=active]:border-primary data-[state=active]:text-primary sm:gap-2.5"
            >
              <Icon aria-hidden className="hidden size-4 shrink-0 sm:block" />
              {label}
              {count !== undefined && (
                <span className="min-w-5 rounded-full bg-muted px-1.5 text-caption leading-[18px] tabular-nums group-data-[state=active]:bg-accent">
                  {count}
                </span>
              )}
            </Tabs.Trigger>
          ))}
        </Tabs.List>,
        host,
      )}
      <Tabs.Content value={value} className="flex flex-col gap-5 outline-none lg:gap-6">
        {children}
      </Tabs.Content>
    </Tabs.Root>
  );
}
