import type { MouseEvent as ReactMouseEvent } from "react";

// Entire card clickable: a click anywhere on a card or table row runs the action marked data-card-action inside it.
// Only mark actions that open or navigate; anything that changes data stays on its own button.
// Keyboard and screen readers use the real link or button, so the card itself takes no role and no tab stop.
export const CARD = "[data-card], tbody > tr";
const ACTION = "[data-card-action]";
const INTERACTIVE = "a, button, input, select, textarea, label, summary, [role=button], [role=option], [role=menuitem], [contenteditable=true], [data-card-ignore]";

export function findCardAction(target: Element): HTMLElement | null {
  const card = target.closest(CARD);
  if (!card) return null;
  const control = target.closest(INTERACTIVE);
  if (control && card.contains(control)) return null;
  const action = card.querySelector<HTMLElement>(ACTION);
  // A card may hold a table: the nearest row or card owns the action.
  if (!action || action.closest(CARD) !== card || action.matches(":disabled")) return null;
  return action;
}

type Click = Pick<ReactMouseEvent, "target" | "button" | "defaultPrevented" | "ctrlKey" | "metaKey" | "shiftKey">;

export function handleCardClick(event: Click) {
  const middle = event.button === 1;
  if (event.defaultPrevented || (event.button !== 0 && !middle)) return;
  const action = findCardAction(event.target as Element);
  // Dragging over text to copy it must not open the card.
  if (!action || window.getSelection()?.toString()) return;
  if (middle && !(action instanceof HTMLAnchorElement)) return;
  // A dialog opened from here gives focus back to the button that opened it.
  action.focus({ preventScroll: true });
  action.dispatchEvent(new MouseEvent("click", {
    bubbles: true,
    cancelable: true,
    ctrlKey: event.ctrlKey || middle,
    metaKey: event.metaKey || middle,
    shiftKey: event.shiftKey,
  }));
}
