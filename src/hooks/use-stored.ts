import { useCallback, useSyncExternalStore } from "react";

const listeners = new Set<() => void>();
// Used when the browser blocks storage; values then last until reload.
const memory = new Map<string, string>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

function read(key: string): string | null {
  try {
    return localStorage.getItem(key) ?? memory.get(key) ?? null;
  } catch {
    return memory.get(key) ?? null;
  }
}

// A string kept in localStorage and shared by every component on the page; null until written and on the server.
export function useStored(key: string): [string | null, (value: string) => void] {
  const value = useSyncExternalStore(subscribe, () => read(key), () => null);
  const store = useCallback((next: string) => {
    memory.set(key, next);
    try {
      localStorage.setItem(key, next);
    } catch { /* Kept in memory. */ }
    listeners.forEach((listener) => listener());
  }, [key]);
  return [value, store];
}
