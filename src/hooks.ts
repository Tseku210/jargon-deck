import { useEffect, useEffectEvent, useSyncExternalStore } from "react";

/** Listen to keydown on the window for as long as the component is mounted. */
export function useKeydown(handler: (e: KeyboardEvent) => void) {
  const onKey = useEffectEvent(handler);
  useEffect(() => {
    const listener = (e: KeyboardEvent) => onKey(e);
    window.addEventListener("keydown", listener);
    return () => window.removeEventListener("keydown", listener);
  }, []);
}

const closest = (e: KeyboardEvent, selector: string) => !!(e.target as HTMLElement | null)?.closest?.(selector);

/** The key press is typing into a field. A read-only field, like a revealed answer, takes no typing. */
export const isTyping = (e: KeyboardEvent) =>
  closest(e, "input:not([readonly]), textarea:not([readonly]), select, [contenteditable]");

/** Space or Enter here already presses a focused button or link. */
export const isOnControl = (e: KeyboardEvent) => isTyping(e) || closest(e, "button, a, summary");

// A clock that renders can read: it ticks every 15 seconds, so due counts
// stay current on a screen left open.
let now = Date.now();
const clockListeners = new Set<() => void>();
let timer: ReturnType<typeof setInterval> | undefined;

const subscribeClock = (l: () => void) => {
  clockListeners.add(l);
  now = Date.now();
  timer ??= setInterval(() => {
    now = Date.now();
    for (const fn of clockListeners) fn();
  }, 15_000);
  return () => {
    clockListeners.delete(l);
    if (clockListeners.size === 0) {
      clearInterval(timer);
      timer = undefined;
    }
  };
};

/** The current time in epoch ms, as of the last tick. */
export const useNow = () => useSyncExternalStore(subscribeClock, () => now);
