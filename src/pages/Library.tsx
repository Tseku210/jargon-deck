import { useHotkey } from "@tanstack/react-hotkeys";
import { useRef, useState, type MouseEvent, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { KeyHint } from "@/components/ui/key-hint";
import { Switch } from "@/components/ui/switch";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { StubBody, TermBody } from "../components/term.tsx";
import { deckLabel, decks, terms } from "../content/index.ts";
import type { Slug } from "../content/types.ts";
import { useNow } from "../hooks.ts";
import { Link } from "../router.tsx";
import { STATUS_LABEL } from "../srs/status.ts";
import { progress, saveSettings } from "../store.ts";
import { FILTER_KEYS, FILTERS, libraryEntries, matchEntries, type Entry, type Filter } from "./library/entries.ts";

/** Same width as Tailwind's `lg`. From here up the term opens beside the list; below it there is only the list. */
const wide = window.matchMedia("(min-width: 64rem)");

/** Text keeps its width whether or not a pane has a scrollbar. */
const STABLE_GUTTER = { scrollbarGutter: "stable" } as const;

type View = { query: string; filter: Filter; picked: Slug };

// Outlives the page, so coming back from a term finds the list as it was, with that term focused.
let view: View = { query: "", filter: "all", picked: terms[0].slug };
let opened: Slug | null = null;

function useView() {
  const [state, setState] = useState(view);
  return [state, (patch: Partial<View>) => setState((s) => (view = { ...s, ...patch }))] as const;
}

const row = (list: HTMLElement | null, selector: string) => list?.querySelector<HTMLElement>(`a[data-term]${selector}`);

export function LibraryPage() {
  const { cards, settings } = progress();
  const now = useNow();
  const [{ query, filter, picked }, setView] = useView();
  const [error, setError] = useState<string | null>(null);
  const search = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLDivElement>(null);

  const entries = libraryEntries(terms, cards, now);
  const found = matchEntries(entries, query);
  const shown = found.filter(FILTERS[filter].test);
  const groups = decks.map((deck) => ({ deck, items: shown.filter((e) => e.term.deck === deck) })).filter((g) => g.items.length > 0);
  const current = shown.find((e) => e.term.slug === picked) ?? shown[0];
  const enabled = new Set(settings.enabledDecks);

  const mountList = (el: HTMLDivElement | null) => {
    list.current = el;
    if (!el || !opened) return;
    const back = row(el, `[data-term="${opened}"]`);
    opened = null;
    if (back) requestAnimationFrame(() => {
      back.focus({ preventScroll: true });
      back.scrollIntoView({ block: "center" });
    });
  };

  // The open term stays open when the new filter includes it, so keep its row in view too.
  const show = (next: Filter) => {
    setView({ filter: next });
    if (wide.matches) requestAnimationFrame(() => row(list.current, '[aria-current="true"]')?.scrollIntoView({ block: "nearest" }));
  };
  const cycle = (step: 1 | -1) => show(FILTER_KEYS[(FILTER_KEYS.indexOf(filter) + step + FILTER_KEYS.length) % FILTER_KEYS.length]);

  // ↑/↓ and j/k walk the rows, starting from the open term; Enter opens the focused one natively.
  const move = (step: 1 | -1) => {
    const links = [...(list.current?.querySelectorAll<HTMLAnchorElement>("a[data-term]") ?? [])];
    if (links.length === 0) return;
    const focused = links.indexOf(document.activeElement as HTMLAnchorElement);
    const at = focused === -1 ? links.findIndex((l) => l.getAttribute("aria-current") === "true") : focused;
    const next = at === -1 ? (step === 1 ? 0 : links.length - 1) : Math.min(links.length - 1, Math.max(0, at + step));
    links[next].focus();
  };

  useHotkey("/", () => search.current?.focus(), { meta: { name: "Search", group: "Library" } });
  useHotkey("F", () => cycle(1), { meta: { name: "Next filter", group: "Library" } });
  useHotkey("Shift+F", () => cycle(-1), { meta: { name: "Previous filter", group: "Library" } });
  useHotkey("J", () => move(1), { meta: { name: "Next term", group: "Library" } });
  useHotkey("K", () => move(-1), { meta: { name: "Previous term", group: "Library" } });
  useHotkey("ArrowDown", () => move(1), { ignoreInputs: false });
  useHotkey("ArrowUp", () => move(-1), { ignoreInputs: false });
  useHotkey("Escape", () => search.current?.blur(), { ignoreInputs: false, enabled: () => document.activeElement === search.current });

  // Wide: a click shows the term beside the list, and Enter opens its page. Narrow: both open the page.
  // `detail` is 0 when the keyboard made the click.
  const click = (e: MouseEvent, slug: Slug) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    if (wide.matches && e.detail > 0) {
      e.preventDefault();
      setView({ picked: slug });
    } else opened = slug;
  };

  const toggleDeck = async (deck: string, on: boolean) => {
    setError(null);
    const next = on ? [...settings.enabledDecks, deck] : settings.enabledDecks.filter((d) => d !== deck);
    try {
      await saveSettings({ enabledDecks: next });
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  };

  return (
    <div className="flex flex-col gap-4 lg:h-full lg:gap-0 lg:border lg:border-border-default">
      <h1 className="text-title lg:sr-only">Library</h1>
      <div className="flex flex-col gap-4 lg:flex-row lg:gap-0 lg:border-b lg:border-border-default">
        <div className="relative lg:w-76 lg:shrink-0 lg:border-r lg:border-border-default lg:p-4">
          <Input
            ref={search}
            type="search"
            placeholder={`Search ${terms.length} terms`}
            aria-label="Search terms"
            aria-keyshortcuts="/"
            className="pointer-coarse:h-11"
            value={query}
            onChange={(e) => setView({ query: e.target.value })}
            onKeyDown={(e) => {
              if (e.key === "Enter" && query.trim()) row(list.current, "")?.click();
            }}
          />
          {/* The browser's clear button takes this spot once there is text. */}
          {query === "" && <KeyHint keys="/" className="pointer-events-none absolute top-1/2 right-2.5 -translate-y-1/2 lg:right-6.5" />}
        </div>
        <div className="flex items-center justify-between gap-4 lg:min-w-0 lg:flex-1 lg:px-5.5">
          <ToggleGroup value={[filter]} onValueChange={([f]) => f && show(f as Filter)} spacing={1} aria-label="Show" aria-keyshortcuts="F" className="flex-wrap">
            {FILTER_KEYS.map((f) => (
              <ToggleGroupItem key={f} value={f} className="pointer-coarse:h-11">
                {FILTERS[f].label}
                {/* Counts follow the search. Each keeps room for its full number, so the row holds still. */}
                <span className="text-left tabular-nums opacity-80" style={{ minWidth: `${String(entries.filter(FILTERS[f].test).length).length}ch` }}>
                  {found.filter(FILTERS[f].test).length}
                </span>
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
          <KeyHint keys="F" className="max-lg:hidden" />
        </div>
      </div>
      <div className="lg:flex lg:min-h-0 lg:flex-1">
        <div className="flex min-h-0 flex-col lg:w-76 lg:shrink-0 lg:border-r lg:border-border-default">
          {error && (
            <p className="text-danger lg:p-4" role="alert">
              {error}
            </p>
          )}
          <div ref={mountList} className="lg:min-h-0 lg:flex-1 lg:overflow-y-auto lg:overscroll-contain" style={STABLE_GUTTER}>
            {found.length === 0 && (
              <Empty text={`No term matches “${query.trim()}”.`} action="Clear the search" onAction={() => setView({ query: "" })} />
            )}
            {found.length > 0 && shown.length === 0 && (
              <Empty
                text={query.trim() ? `No match here for “${query.trim()}”.` : FILTERS[filter].empty}
                action={`Show all ${found.length}`}
                onAction={() => show("all")}
              />
            )}
            {groups.map(({ deck, items }) => (
              <section key={deck} className="pb-4">
                <header className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-border-default bg-surface-page py-2 pointer-coarse:min-h-11 lg:px-4">
                  <h2 className="text-caption text-content-secondary">
                    {deckLabel(deck)} <span className="text-content-tertiary tabular-nums">{items.length}</span>
                  </h2>
                  <label className="flex shrink-0 items-center" title={`New cards from ${deckLabel(deck)}`}>
                    <Switch aria-label={`New cards from ${deckLabel(deck)}`} checked={enabled.has(deck)} onCheckedChange={(on) => toggleDeck(deck, on)} />
                  </label>
                </header>
                <ul>
                  {items.map((e) => (
                    <li key={e.term.slug}>
                      <Link
                        href={`/terms/${e.term.slug}`}
                        data-term={e.term.slug}
                        aria-current={e === current ? "true" : undefined}
                        onFocus={() => wide.matches && setView({ picked: e.term.slug })}
                        onClick={(ev) => click(ev, e.term.slug)}
                        className="flex scroll-mt-12 items-center justify-between gap-3 py-1.5 text-body text-content-secondary outline-none hover:bg-surface-sunken hover:text-content-primary focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent focus-visible:outline-solid pointer-coarse:min-h-11 lg:px-4 lg:text-caption lg:aria-[current=true]:bg-surface-sunken lg:aria-[current=true]:text-content-primary"
                      >
                        <span className="min-w-0 break-words">{e.term.name}</span>
                        <span className={`shrink-0 text-caption tabular-nums ${e.due ? "text-accent" : "text-content-tertiary"}`}>
                          {e.status === "suspended" ? "off" : e.when}
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        </div>
        {current && <Reader key={current.term.slug} entry={current} />}
      </div>
    </div>
  );
}

/** The open term, beside the list. Keyed by slug, so each term starts at the top. */
function Reader({ entry: { term, status, due, when } }: { entry: Entry }) {
  return (
    <article aria-label={term.name} className="flex min-w-0 flex-1 flex-col gap-8 overflow-y-auto overscroll-contain p-8 max-lg:hidden" style={STABLE_GUTTER}>
      <header className="flex flex-col gap-3">
        <div className="flex items-baseline justify-between gap-4 text-caption text-content-tertiary">
          <p>
            {deckLabel(term.deck)} · {due ? <span className="text-accent">Due</span> : STATUS_LABEL[status]}
            {!due && when && `, next in ${when}`}
          </p>
          <Link href={`/terms/${term.slug}`} onClick={() => (opened = term.slug)} className="shrink-0 text-content-secondary hover:text-content-primary">
            <KeyHint keys="Enter">Open</KeyHint>
          </Link>
        </div>
        <h2 className="text-title break-words text-balance">{term.name}</h2>
      </header>
      {term.kind === "authored" ? <TermBody term={term} /> : <StubBody term={term} />}
    </article>
  );
}

function Empty({ text, action, onAction }: { text: ReactNode; action: string; onAction: () => void }) {
  return (
    <div className="lg:p-4">
      <div className="flex flex-col items-start gap-2 border border-border-default p-4" role="status">
        <p className="max-w-full break-words">{text}</p>
        <Button variant="outline" onClick={onAction} className="pointer-coarse:h-11">
          {action}
        </Button>
      </div>
    </div>
  );
}
