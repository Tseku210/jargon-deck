// The lab: compare demos for a word before one goes into the deck. Served at /lab/ by `npm run dev`.
// Nothing in src imports it, so it is never built or deployed. The steps are in
// .claude/skills/add-word/SKILL.md.
//
//   lab/words/<slug>/word.tsx        the draft: an AuthoredTerm without its Demo
//   lab/words/<slug>/<n>-<name>.tsx  one demo: a Variant
import { MoonIcon, SunIcon } from "@phosphor-icons/react";
import { StrictMode, useCallback, useEffect, useLayoutEffect, useRef, useState, type ComponentType } from "react";
import { createRoot } from "react-dom/client";
import { TermBody } from "@/components/term.tsx";
import { Button } from "@/components/ui/button";
import { KeyHint } from "@/components/ui/key-hint";
import type { AuthoredTerm } from "@/content/types.ts";
import { setTheme, useTheme } from "@/theme.ts";
import type { Variant } from "./variant.ts";
import "@/index.css";
import "./picker.css";

type VariantFile = { default: ComponentType; variant: Variant };
type Word = { term: AuthoredTerm; demos: (Variant & { Demo: ComponentType })[] };

const drafts = import.meta.glob<AuthoredTerm>("./words/*/word.tsx", { eager: true, import: "default" });
const files = import.meta.glob<VariantFile>("./words/*/[0-9]*-*.tsx", { eager: true });

const words = Object.entries(drafts).map(([path, term]): Word => {
  const dir = path.replace(/word\.tsx$/, "");
  const demos = Object.keys(files)
    .filter((f) => f.startsWith(dir))
    .sort((a, b) => a.localeCompare(b, "en", { numeric: true }))
    .map((f) => ({ ...files[f].variant, Demo: files[f].default }));
  return { term, demos };
});

/** The frame adds its 1px border on each side. */
const PHONE = { width: 390, height: 760 };

/** What the page shows, kept in the URL so a reload or a hot update comes back to it. */
type Place = { word: string; v: number; phone: boolean };
const params = new URLSearchParams(location.search);
/** Set inside the phone frame: the same page without its controls. */
const framed = params.has("framed");
const query = (p: Place) => `?${new URLSearchParams({ word: p.word, v: String(p.v + 1), ...(p.phone && { phone: "" }) })}`;

function startingPlace(): Place {
  const word = words.find((w) => w.term.slug === params.get("word")) ?? words[0];
  const v = Number(params.get("v") ?? 1) - 1;
  return { word: word?.term.slug ?? "", v: word?.demos[v] ? v : 0, phone: params.has("phone") };
}

function Shown({ word, v }: { word: Word; v: number }) {
  const demo = word.demos[v];
  const term: AuthoredTerm = { ...word.term, Demo: demo?.Demo, demoCaption: demo?.caption };
  return (
    <article className="flex flex-col gap-10">
      <div className="flex flex-col gap-3">
        <p className="font-mono text-caption text-content-tertiary uppercase">{term.deck}</p>
        <h1 className="font-mono text-display break-words">{term.name}</h1>
      </div>
      <TermBody key={v} term={term} />
    </article>
  );
}

function ThemeToggle() {
  const theme = useTheme();
  const next = theme === "dark" ? "light" : "dark";
  const Icon = next === "dark" ? MoonIcon : SunIcon;
  return (
    <Button variant="ghost" size="icon-sm" onClick={() => setTheme(next)} aria-label={`Switch to ${next} theme`}>
      <Icon aria-hidden="true" />
    </Button>
  );
}

function Picker({ names, current, pick }: { names: string[]; current: number; pick: (n: number) => void }) {
  const nav = useRef<HTMLElement>(null);
  const highlight = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const place = () => {
      const item = nav.current?.querySelectorAll<HTMLElement>(".proto-picker-item")[current];
      if (!item || !highlight.current) return;
      highlight.current.style.width = `${item.offsetWidth}px`;
      highlight.current.style.transform = `translateX(${item.offsetLeft}px)`;
    };
    place();
    addEventListener("resize", place);
    return () => removeEventListener("resize", place);
  }, [current, names.join()]);
  useLayoutEffect(() => {
    requestAnimationFrame(() => requestAnimationFrame(() => nav.current?.setAttribute("data-ready", "")));
  }, []);
  return (
    <nav ref={nav} className="proto-picker" aria-label="Demos">
      <span ref={highlight} className="proto-picker-highlight" aria-hidden="true" />
      {names.map((name, n) => (
        <button
          key={name}
          type="button"
          className="proto-picker-item"
          data-active={n === current ? "" : undefined}
          aria-current={n === current ? "true" : undefined}
          onClick={(e) => {
            // After a mouse click, the arrow keys go back to switching demos.
            if (e.detail) e.currentTarget.blur();
            pick(n);
          }}
        >
          {name}
        </button>
      ))}
    </nav>
  );
}

function Lab() {
  const [place, setPlace] = useState(startingPlace);
  const word = words.find((w) => w.term.slug === place.word) ?? words[0];
  const count = word?.demos.length ?? 0;

  const go = useCallback((next: Place) => {
    history.replaceState(null, "", query(next));
    setPlace(next);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target instanceof HTMLElement ? e.target : null;
      if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey || el?.closest("input, textarea, select, [contenteditable]")) return;
      const n = Number(e.key);
      // Arrows inside a control in the demo belong to the demo.
      const inControl = !!el?.closest("[role=group], [role=slider], [role=radiogroup]");
      if (n >= 1 && n <= count) go({ ...place, v: n - 1 });
      else if (e.key === "ArrowRight" && !inControl) go({ ...place, v: (place.v + 1) % count });
      else if (e.key === "ArrowLeft" && !inControl) go({ ...place, v: (place.v - 1 + count) % count });
      else if (e.key === "p") go({ ...place, phone: !place.phone });
    };
    // Keys pressed inside the phone frame are for this page too.
    const onFrame = (e: MessageEvent) => {
      if (e.origin === location.origin && typeof e.data?.labKey === "string") onKey(new KeyboardEvent("keydown", { key: e.data.labKey }));
    };
    document.addEventListener("keydown", onKey);
    addEventListener("message", onFrame);
    return () => {
      document.removeEventListener("keydown", onKey);
      removeEventListener("message", onFrame);
    };
  }, [place, count, go]);

  if (!word) {
    return <p className="p-6 text-body text-content-secondary">No words in the lab. Start one with /add-word.</p>;
  }
  const demo = word.demos[place.v];

  return (
    <div className="mx-auto flex min-h-dvh max-w-3xl flex-col gap-8 px-4 pt-6 pb-28 sm:px-6">
      <header className="flex flex-col gap-3 border-b border-border-default pb-4">
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
          <span className="font-mono text-body">lab</span>
          {words.length > 1 &&
            words.map((w) => (
              <a
                key={w.term.slug}
                href={query({ ...place, word: w.term.slug, v: 0 })}
                aria-current={w === word ? "page" : undefined}
                className="text-caption text-content-secondary hover:text-content-primary aria-[current=page]:text-content-primary"
              >
                {w.term.name}
              </a>
            ))}
          <div className="ml-auto flex items-center gap-2">
            <Button variant="ghost" size="sm" aria-pressed={place.phone} onClick={() => go({ ...place, phone: !place.phone })}>
              <KeyHint keys="P">{place.phone ? "Desktop" : "Phone"}</KeyHint>
            </Button>
            <ThemeToggle />
          </div>
        </div>
        <p className="min-h-12 font-sans text-body text-content-secondary">
          {demo ? (
            <>
              <span className="text-content-primary">
                {place.v + 1}. {demo.name}:
              </span>{" "}
              {demo.idea}
            </>
          ) : (
            "No demos yet."
          )}
        </p>
      </header>
      {place.phone ? (
        // A real 390px viewport, so the demo's own breakpoints apply.
        <iframe
          key={`${word.term.slug}-${place.v}`}
          src={`${query({ ...place, phone: false })}&framed`}
          title={`${word.term.name} on a phone`}
          width={PHONE.width + 2}
          height={PHONE.height}
          className="mx-auto max-w-full border border-border-strong"
        />
      ) : (
        <Shown word={word} v={place.v} />
      )}
      {count > 0 && <Picker names={word.demos.map((d) => d.name)} current={place.v} pick={(v) => go({ ...place, v })} />}
    </div>
  );
}

/** The page inside the phone frame: only the word. It hands its keys to the page around it. */
function Framed() {
  const place = startingPlace();
  const word = words.find((w) => w.term.slug === place.word);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || !/^([1-9]|p)$/.test(e.key)) return;
      parent.postMessage({ labKey: e.key }, location.origin);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);
  return <div className="px-4 py-6">{word && <Shown word={word} v={place.v} />}</div>;
}

// One root, even when hot reload runs this file again.
const w = window as { labRoot?: ReturnType<typeof createRoot> };
(w.labRoot ??= createRoot(document.getElementById("root")!)).render(<StrictMode>{framed ? <Framed /> : <Lab />}</StrictMode>);
