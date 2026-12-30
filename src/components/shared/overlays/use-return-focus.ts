"use client";

import { useLayoutEffect } from "react";

// Mantine gives focus back only when `opened` turns false; most dialogs here unmount instead, which would drop focus on <body>.
export function useReturnFocus(opened: boolean) {
  useLayoutEffect(() => {
    if (!opened) return;
    const opener = document.activeElement as HTMLElement | null;
    return () => {
      setTimeout(() => {
        const current = document.activeElement;
        if (current && current !== document.body) return;
        // The row that opened the dialog may be gone after a decision; stay in the page content then.
        const target = opener?.isConnected && opener !== document.body ? opener : document.getElementById("main-content");
        target?.focus({ preventScroll: true });
      });
    };
  }, [opened]);
}
