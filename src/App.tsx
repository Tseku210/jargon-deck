import type { ReactNode } from "react";
import { LibraryPage } from "./pages/Library.tsx";
import { ReviewPage } from "./pages/Review.tsx";
import { SettingsPage } from "./pages/Settings.tsx";
import { TermPage } from "./pages/Term.tsx";
import { TodayPage } from "./pages/Today.tsx";
import { Link, usePath } from "./router.tsx";
import { load, useStore } from "./store.ts";

const NAV = [
  { href: "/", label: "Today" },
  { href: "/terms", label: "Library" },
  { href: "/settings", label: "Settings" },
];

function route(path: string): ReactNode {
  if (path === "/") return <TodayPage />;
  if (path === "/review") return <ReviewPage />;
  if (path === "/terms") return <LibraryPage />;
  if (path === "/settings") return <SettingsPage />;
  const term = path.match(/^\/terms\/([^/]+)$/);
  if (term) return <TermPage key={term[1]} slug={decodeURIComponent(term[1])} />;
  return (
    <div>
      <h1>Not found</h1>
      <Link href="/">Go to Today</Link>
    </div>
  );
}

export function App() {
  const path = usePath();
  const store = useStore();
  const section = path === "/" || path === "/review" ? "/" : `/${path.split("/")[1]}`;

  return (
    <>
      <header className="topbar">
        <Link href="/" className="brand">
          termdeck
        </Link>
        <nav aria-label="Main">
          {NAV.map((n) => (
            <Link key={n.href} href={n.href} aria-current={section === n.href ? "page" : undefined}>
              {n.label}
            </Link>
          ))}
        </nav>
      </header>
      <main>
        {store.status === "loading" && <p className="muted">Loading…</p>}
        {store.status === "error" && (
          <div className="error" role="alert">
            <p>Could not load your progress: {store.message}</p>
            <button type="button" className="button" onClick={load}>
              Try again
            </button>
          </div>
        )}
        {store.status === "ready" && route(path)}
      </main>
    </>
  );
}
