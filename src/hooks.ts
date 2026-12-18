import { useSyncExternalStore } from "react";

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
