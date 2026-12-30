"use client";

import { useLayoutEffect, useRef } from "react";
import { Tabs, type TabsListProps } from "@mantine/core";

// The tabs of a page or card. The white marker slides from the last tab to the chosen one.
export function TabList({ value, ...props }: TabsListProps & { value: string }) {
  const list = useRef<HTMLDivElement>(null);
  const last = useRef<{ left: number; width: number }>(undefined);

  useLayoutEffect(() => {
    const tab = list.current?.querySelector<HTMLElement>("[data-active]");
    if (!tab) return;
    const from = last.current;
    const to = { left: tab.offsetLeft, width: tab.offsetWidth };
    last.current = to;
    if (!from || from.left === to.left || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    tab.animate(
      [{ translate: `${from.left - to.left}px`, width: `${from.width}px` }, { translate: "0px", width: `${to.width}px` }],
      { duration: 200, easing: "cubic-bezier(0.2, 0, 0, 1)", pseudoElement: "::before" },
    );
  }, [value]);

  return <Tabs.List ref={list} {...props} />;
}
