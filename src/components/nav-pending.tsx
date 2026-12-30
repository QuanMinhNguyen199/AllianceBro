"use client";

import { createContext, useCallback, useContext, useLayoutEffect, useRef, useState } from "react";
import { useLinkStatus } from "next/link";

// A page that arrives sooner than this shows no skeleton, so quick changes do not flash.
const SKELETON_DELAY = 120;

type Report = (href: string | null) => void;
const NavPendingContext = createContext<Report>(() => {});
export const NavPendingProvider = NavPendingContext.Provider;
export const useNavReport = () => useContext(NavPendingContext);

// The page the user asked for and is still waiting on. Any page that arrives ends the wait.
export function useNavPending(pathname: string) {
  const [from, setFrom] = useState(pathname);
  const [target, setTarget] = useState<string | null>(null);
  const [slow, setSlow] = useState(false);
  const timer = useRef<number>(undefined);
  if (from !== pathname) {
    setFrom(pathname);
    setTarget(null);
    setSlow(false);
  }
  const report = useCallback<Report>((href) => {
    window.clearTimeout(timer.current);
    setTarget(href);
    setSlow(false);
    if (href) timer.current = window.setTimeout(() => setSlow(true), SKELETON_DELAY);
  }, []);
  return { target, slow, report };
}

// Put inside a Link in the page: tells the shell while that link's page is on its way.
export function LinkSignal({ href }: { href: string }) {
  const { pending } = useLinkStatus();
  const report = useContext(NavPendingContext);
  useLayoutEffect(() => {
    if (!pending) return;
    report(href);
    return () => report(null);
  }, [pending, href, report]);
  return null;
}
