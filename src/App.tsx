import { useHotkey, type Hotkey } from "@tanstack/react-hotkeys";
import { MoonIcon, SunIcon } from "@phosphor-icons/react";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { KeyHint } from "@/components/ui/key-hint";
import { cn } from "@/lib/utils";
import { LibraryPage } from "./pages/Library.tsx";
import { ReviewPage } from "./pages/Review.tsx";
import { SettingsPage } from "./pages/Settings.tsx";
import { TermPage } from "./pages/Term.tsx";
import { TodayPage } from "./pages/Today.tsx";
import { Link, navigate, usePath } from "./router.tsx";
import { load, useStore } from "./store.ts";
import { setTheme, useTheme } from "./theme.ts";

const NAV = [
  { href: "/", label: "Today", key: "T" },
  { href: "/review", label: "Review", key: "R" },
  { href: "/terms", label: "Library", key: "L" },
  { href: "/settings", label: "Settings", key: "," },
] as const;

function route(path: string): ReactNode {
  if (path === "/") return <TodayPage />;
  if (path === "/review") return <ReviewPage />;
  if (path === "/terms") return <LibraryPage />;
  if (path === "/settings") return <SettingsPage />;
  const term = path.match(/^\/terms\/([^/]+)$/);
  if (term) return <TermPage key={term[1]} slug={decodeURIComponent(term[1])} />;
  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-title">Not found</h1>
      <Link href="/" className="text-accent">
        Go to Today
      </Link>
    </div>
  );
}

function NavKey({ href, label, keyName }: { href: string; label: string; keyName: Hotkey }) {
  useHotkey(keyName, () => navigate(href), { meta: { name: label, group: "Go to" } });
  return null;
}

/**
 * One icon button, not a nav link: it changes the page, it doesn't go anywhere. It shows the mode
 * a press switches to. The button draws at 28px; its hit area reaches 44px.
 */
function ThemeToggle() {
  const theme = useTheme();
  const next = theme === "dark" ? "light" : "dark";
  const Icon = next === "dark" ? MoonIcon : SunIcon;
  return (
    <Button variant="ghost" size="icon-sm" className="relative before:absolute before:-inset-2" onClick={() => setTheme(next)} aria-label={`Switch to ${next} theme`} title={`Switch to ${next} theme`}>
      <Icon aria-hidden="true" />
    </Button>
  );
}

export function App() {
  const path = usePath();
  const store = useStore();
  const section = `/${path.split("/")[1]}`;

  return (
    <div
      className={cn(
        "mx-auto flex min-h-dvh max-w-3xl flex-col gap-10 px-4 py-6 sm:px-6",
        // The Library fills a wide window with two panes that scroll on their own.
        path === "/terms" && "lg:h-dvh lg:max-w-5xl lg:gap-6",
      )}
    >
      {/* On a phone the brand and the theme share the top line and the nav moves to the next. */}
      <header className="flex flex-wrap items-center gap-x-8 gap-y-3">
        <Link href="/" className="font-mono text-body text-content-primary">
          jargon deck
        </Link>
        <nav aria-label="Main" className="flex flex-wrap gap-x-6 gap-y-2 max-sm:order-last max-sm:basis-full sm:ml-auto">
          {NAV.map((n) => (
            <Link
              key={n.href}
              href={n.href}
              aria-current={section === n.href ? "page" : undefined}
              aria-keyshortcuts={n.key}
              className="text-content-secondary transition-colors duration-fast hover:text-content-primary aria-[current=page]:text-content-primary"
            >
              <KeyHint keys={n.key}>{n.label}</KeyHint>
              <NavKey href={n.href} label={n.label} keyName={n.key} />
            </Link>
          ))}
        </nav>
        <div className="max-sm:ml-auto">
          <ThemeToggle />
        </div>
      </header>
      <main className={cn("flex-1", path === "/terms" && "lg:min-h-0")}>
        {store.status === "loading" && <p className="text-caption text-content-tertiary">Loading…</p>}
        {store.status === "error" && (
          <div className="flex flex-col items-start gap-3" role="alert">
            <p className="text-danger">Could not load your progress: {store.message}</p>
            <Button variant="outline" onClick={load}>
              Try again
            </Button>
          </div>
        )}
        {store.status === "ready" && route(path)}
      </main>
    </div>
  );
}
