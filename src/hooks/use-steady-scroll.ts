import { useEffect, useRef, type MouseEvent, type UIEvent } from "react";

// Folding a section near the end of the page makes the page shorter, and the browser then pulls everything down.
// An empty strip holds the current height until the reader scrolls up, so the clicked row stays under the pointer.
export function useSteadyScroll(pageKey: string) {
  const strip = useRef<HTMLDivElement>(null);
  const hold = (height: number) => {
    if (strip.current) strip.current.style.height = `${height}px`;
  };

  useEffect(() => {
    if (strip.current) strip.current.style.height = "0px";
  }, [pageKey]);

  const handlers = {
    onClickCapture(event: MouseEvent<HTMLElement>) {
      const target = event.target as Element;
      if (target.closest("[role=tab]")) hold(0);
      else if (target.closest("button[aria-expanded]:not([aria-haspopup]), summary")) hold(event.currentTarget.scrollTop + event.currentTarget.clientHeight);
    },
    onScroll({ target, currentTarget }: UIEvent<HTMLElement>) {
      if (target !== currentTarget || !strip.current) return;
      const seen = currentTarget.scrollTop + currentTarget.clientHeight;
      if (strip.current.offsetHeight > seen) hold(seen);
    },
  };
  return [strip, handlers] as const;
}
