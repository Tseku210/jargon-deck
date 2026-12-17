import { describe, expect, test } from "vitest";
import { slug, type AuthoredTerm, type StubTerm, type Term } from "../content/types.ts";
import { DEFAULT_SETTINGS, type CardRow, type Settings } from "./model.ts";
import { nextItems, type QueueItem } from "./queue.ts";
import { newCard } from "./schedule.ts";

const MINUTE = 60_000;
// 09:00 local; the local day started at 00:00 local, which need not be a UTC midnight.
const now = Date.UTC(2026, 11, 17, 9);
const startOfDay = now - 9 * 60 * MINUTE;

const authored = (s: string, deck = "Commerce backend"): AuthoredTerm => ({
  kind: "authored",
  slug: slug(s),
  name: s,
  deck,
  definition: "d",
  cues: ["a", "b"],
  sources: [],
});
const stub = (s: string, deck: string): StubTerm => ({ kind: "stub", slug: slug(s), name: s, deck, sources: [] });

const row = (id: string, due: number, extra: Partial<CardRow> = {}): CardRow => ({
  id,
  fsrs: { ...newCard(id, due, DEFAULT_SETTINGS) },
  due,
  introducedAt: startOfDay - 24 * 60 * MINUTE,
  suspended: false,
  ...extra,
});

const run = (terms: Term[], cards: CardRow[], settings: Partial<Settings> = {}) =>
  nextItems({ terms, cards, settings: { ...DEFAULT_SETTINGS, ...settings }, now, startOfDay });

const ids = (items: QueueItem[]) => items.map((i) => (i.type === "learn" ? `learn:${i.term.slug}` : i.id));

describe("new cards", () => {
  test("a new authored term is a Learn item that introduces both its cards", () => {
    expect(run([authored("atp")], [])).toEqual([
      { type: "learn", term: expect.objectContaining({ slug: "atp" }), cardIds: ["atp:recall", "atp:explain"] },
    ]);
  });

  test("newPerDay counts terms introduced since the local start of day", () => {
    const terms = [authored("a"), authored("b"), authored("c")];
    const today = { introducedAt: startOfDay + MINUTE };
    const introducedToday = [row("x:recall", now + 60 * 24 * MINUTE, today), row("x:explain", now + 60 * 24 * MINUTE, today)];
    const introducedYesterday = row("y:explain", now + 60 * 24 * MINUTE, { introducedAt: startOfDay - MINUTE });
    expect(ids(run(terms, [...introducedToday, introducedYesterday], { newPerDay: 3 }))).toEqual(["learn:a", "learn:b"]);
    expect(ids(run(terms, [...introducedToday, introducedYesterday], { newPerDay: 1 }))).toEqual([]);
    expect(ids(run(terms, [], { newPerDay: 1 }))).toEqual(["learn:a"]);
  });

  test("disabled decks give no new cards", () => {
    const terms = [authored("a", "Off"), stub("s", "On")];
    expect(ids(run(terms, [], { enabledDecks: ["On"] }))).toEqual(["s:explain"]);
  });

  test("new cards follow registry order", () => {
    expect(ids(run([authored("a"), stub("s", "Commerce backend")], []))).toEqual(["learn:a", "s:explain"]);
  });
});

describe("due cards", () => {
  test("come before new cards, oldest first, interleaved across decks", () => {
    const terms = [stub("a1", "A"), stub("a2", "A"), stub("b1", "B"), authored("n")];
    const cards = [row("a1:explain", now - 3 * MINUTE), row("a2:explain", now - 2 * MINUTE), row("b1:explain", now - MINUTE)];
    expect(ids(run(terms, cards))).toEqual(["a1:explain", "b1:explain", "a2:explain", "learn:n"]);
  });

  test("suspended cards never come back", () => {
    const terms = [stub("a", "A")];
    expect(run(terms, [row("a:explain", now - MINUTE, { suspended: true })])).toEqual([]);
  });

  test("due cards from a disabled deck still come back", () => {
    expect(ids(run([stub("a", "A")], [row("a:explain", now - MINUTE)], { enabledDecks: [] }))).toEqual(["a:explain"]);
  });
});

describe("learn-ahead", () => {
  test("with nothing due, shows the card due within 20 minutes", () => {
    const cards = [row("a:explain", now + 15 * MINUTE), row("b:explain", now + 10 * MINUTE)];
    expect(ids(run([stub("a", "A"), stub("b", "A")], cards))).toEqual(["b:explain"]);
  });

  test("does not reach past 20 minutes", () => {
    expect(run([stub("a", "A")], [row("a:explain", now + 21 * MINUTE)])).toEqual([]);
  });

  test("waits while anything is due", () => {
    const cards = [row("a:explain", now - MINUTE), row("b:explain", now + 5 * MINUTE)];
    expect(ids(run([stub("a", "A"), stub("b", "A")], cards))).toEqual(["a:explain"]);
  });
});
