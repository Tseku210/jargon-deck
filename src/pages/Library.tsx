import { useState } from "react";
import { decks, terms } from "../content/index.ts";
import type { Term } from "../content/types.ts";
import { useNow } from "../hooks.ts";
import { Link } from "../router.tsx";
import { STATUS_LABEL, termProgress } from "../srs/status.ts";
import { progress, saveSettings } from "../store.ts";
import { relativeDue } from "../time.ts";

const searchText = (t: Term) =>
  [t.name, ...(t.kind === "authored" ? [...(t.aliases ?? []), t.definition] : [])].join(" ").toLowerCase();

export function LibraryPage() {
  const { cards, settings } = progress();
  const now = useNow();
  const [query, setQuery] = useState("");
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const [error, setError] = useState<string | null>(null);

  const rows = new Map(cards.map((c) => [c.id, c]));
  const enabled = new Set(settings.enabledDecks);
  const q = query.trim().toLowerCase();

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
    <div className="library">
      <h1>Library</h1>
      <input
        className="search"
        type="search"
        placeholder={`Search ${terms.length} terms`}
        aria-label="Search terms"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      {decks.map((deck) => {
        const inDeck = terms.filter((t) => t.deck === deck && (q === "" || searchText(t).includes(q)));
        if (inDeck.length === 0) return null;
        const on = enabled.has(deck);
        const open = on || q !== "" || expanded.has(deck);
        return (
          <section key={deck} className="deck">
            <header className="deck-header">
              <h2>
                <button type="button" className="deck-name" aria-expanded={open} onClick={() => toggleExpanded(deck)}>
                  {deck} <span className="muted">{inDeck.length}</span>
                </button>
              </h2>
              <label className="switch">
                <input type="checkbox" aria-label={`New cards from ${deck}`} checked={on} onChange={(e) => toggleDeck(deck, e.target.checked)} />
                <span>{on ? "New cards on" : "Off"}</span>
              </label>
            </header>
            {open && (
              <ul className="term-list">
                {inDeck.map((t) => {
                  const p = termProgress(t, rows);
                  return (
                    <li key={t.slug}>
                      <Link href={`/terms/${t.slug}`}>{t.name}</Link>
                      {t.kind === "stub" && <span className="muted"> · link only</span>}
                      <span className="term-meta">
                        <span className="chip" data-status={p.status}>
                          {STATUS_LABEL[p.status]}
                        </span>
                        {p.nextDue !== null && <span className="muted">{relativeDue(p.nextDue, now)}</span>}
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        );
      })}
    </div>
  );
}
