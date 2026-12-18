import { useHotkey } from "@tanstack/react-hotkeys";
import { useRef, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { KeyHint } from "@/components/ui/key-hint";
import { Switch } from "@/components/ui/switch";
import { decks, terms } from "../content/index.ts";
import type { Term } from "../content/types.ts";
import { useNow } from "../hooks.ts";
import { Link } from "../router.tsx";
import { STATUS_LABEL, termProgress, type TermStatus } from "../srs/status.ts";
import { progress, saveSettings } from "../store.ts";
import { relativeDue } from "../time.ts";

const STATUS_BADGE: Record<TermStatus, "outline" | "secondary" | "default" | "ghost"> = {
  new: "outline",
  learning: "secondary",
  review: "default",
  suspended: "ghost",
};

const searchText = (t: Term) =>
  [t.name, ...(t.kind === "authored" ? [...(t.aliases ?? []), t.definition] : [])].join(" ").toLowerCase();

export function LibraryPage() {
  const { cards, settings } = progress();
  const now = useNow();
  const [query, setQuery] = useState("");
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const [error, setError] = useState<string | null>(null);
  const search = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLDivElement>(null);

  const rows = new Map(cards.map((c) => [c.id, c]));
  const enabled = new Set(settings.enabledDecks);
  const q = query.trim().toLowerCase();

  // ↑/↓ and j/k walk the term links; Enter opens the focused one natively.
  const move = (step: 1 | -1) => {
    const links = [...(list.current?.querySelectorAll<HTMLAnchorElement>("a[data-term]") ?? [])];
    if (links.length === 0) return;
    const at = links.indexOf(document.activeElement as HTMLAnchorElement);
    const next = at === -1 ? (step === 1 ? 0 : links.length - 1) : Math.min(links.length - 1, Math.max(0, at + step));
    links[next].focus();
  };
  useHotkey("/", () => search.current?.focus(), { meta: { name: "Search", group: "Library" } });
  useHotkey("J", () => move(1), { meta: { name: "Next term", group: "Library" } });
  useHotkey("K", () => move(-1), { meta: { name: "Previous term", group: "Library" } });
  useHotkey("ArrowDown", () => move(1), { ignoreInputs: false });
  useHotkey("ArrowUp", () => move(-1), { ignoreInputs: false });
  useHotkey("Escape", () => search.current?.blur(), { ignoreInputs: false, enabled: () => document.activeElement === search.current });

  const toggleDeck = async (deck: string, on: boolean) => {
    setError(null);
    const next = on ? [...settings.enabledDecks, deck] : settings.enabledDecks.filter((d) => d !== deck);
    try {
      await saveSettings({ enabledDecks: next });
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  };

  const toggleExpanded = (deck: string) =>
    setExpanded((s) => {
      const n = new Set(s);
      if (n.has(deck)) n.delete(deck);
      else n.add(deck);
      return n;
    });

  return (
    <div className="flex flex-col gap-8">
      <h1 className="text-title">Library</h1>
      <div className="relative">
        <Input
          ref={search}
          type="search"
          placeholder={`Search ${terms.length} terms`}
          aria-label="Search terms"
          aria-keyshortcuts="/"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <KeyHint keys="/" className="pointer-events-none absolute top-1/2 right-2.5 -translate-y-1/2" />
      </div>
      {error && (
        <p className="text-danger" role="alert">
          {error}
        </p>
      )}
      <div ref={list} className="flex flex-col gap-4">
        {decks.map((deck) => {
          const inDeck = terms.filter((t) => t.deck === deck && (q === "" || searchText(t).includes(q)));
          if (inDeck.length === 0) return null;
          const on = enabled.has(deck);
          const open = on || q !== "" || expanded.has(deck);
          return (
            <section key={deck} className="flex flex-col gap-3">
              <header className="flex flex-wrap items-center justify-between gap-4 border-b border-border-default pb-3">
                <h2>
                  <Button variant="ghost" aria-expanded={open} onClick={() => toggleExpanded(deck)}>
                    <span aria-hidden="true" className="text-content-tertiary">
                      {open ? "▾" : "▸"}
                    </span>
                    {deck}
                    <span className="text-content-tertiary">{inDeck.length}</span>
                  </Button>
                </h2>
                <label className="flex items-center gap-3 text-caption text-content-secondary">
                  {on ? "New cards on" : "Off"}
                  <Switch aria-label={`New cards from ${deck}`} checked={on} onCheckedChange={(checked) => toggleDeck(deck, checked)} />
                </label>
              </header>
              {open && (
                <ul className="flex flex-col">
                  {inDeck.map((t) => {
                    const p = termProgress(t, rows);
                    return (
                      <li key={t.slug}>
                        <Link
                          href={`/terms/${t.slug}`}
                          data-term
                          className="-mx-2 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 px-2 py-2 hover:bg-surface-sunken focus-visible:bg-surface-sunken focus-visible:outline-none"
                        >
                          <span className="text-content-primary">
                            {t.name}
                            {t.kind === "stub" && <span className="text-caption text-content-tertiary"> · link only</span>}
                          </span>
                          <span className="flex items-center gap-3">
                            {p.nextDue !== null && <span className="text-caption text-content-tertiary">{relativeDue(p.nextDue, now)}</span>}
                            <Badge variant={STATUS_BADGE[p.status]}>{STATUS_LABEL[p.status]}</Badge>
                          </span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>
          );
        })}
      </div>
    </div>
  );
}
