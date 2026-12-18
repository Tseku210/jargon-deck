import { useSyncExternalStore } from "react";

/**
 * Light or dark, on this device. Until you pick one, the page follows the OS; the header button
 * switches to the other mode and remembers it in localStorage, not in D1, so a phone and a laptop
 * can differ. index.html applies a saved choice before the first paint, so a page load never
 * flashes the other mode; src/theme.css reads it from data-theme on <html>.
 */
export type Theme = "light" | "dark";

const KEY = "termdeck.theme";
const listeners = new Set<() => void>();
const systemDark = typeof window === "undefined" ? null : matchMedia("(prefers-color-scheme: dark)");

function saved(): Theme | null {
  try {
    const v = localStorage.getItem(KEY);
    return v === "light" || v === "dark" ? v : null;
  } catch {
    return null;
  }
}

const shown = (): Theme => saved() ?? (systemDark?.matches ? "dark" : "light");
let current = shown();

/** The browser bar takes the page colour, whichever mode is showing. */
function paintBrowserBar() {
  const meta = document.querySelector('meta[name="theme-color"]');
  meta?.setAttribute("content", getComputedStyle(document.documentElement).getPropertyValue("--surface-page").trim());
}

function update() {
  current = shown();
  paintBrowserBar();
  listeners.forEach((l) => l());
}

export function setTheme(theme: Theme) {
  try {
    localStorage.setItem(KEY, theme);
  } catch {}
  document.documentElement.dataset.theme = theme;
  update();
}

if (systemDark) {
  // The stylesheet may not be in yet while this module runs.
  if (document.readyState === "complete") requestAnimationFrame(paintBrowserBar);
  else addEventListener("load", paintBrowserBar, { once: true });
  systemDark.addEventListener("change", update);
}

export function useTheme(): Theme {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => current,
  );
}
