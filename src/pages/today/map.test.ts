import { describe, expect, test } from "vitest";
import { slug, type AuthoredTerm, type StubTerm } from "../../content/types.ts";
import { DEFAULT_SETTINGS, type CardRow } from "../../srs/model.ts";
import { nextItems } from "../../srs/queue.ts";
import { newCard } from "../../srs/schedule.ts";
import { cellStatus, termCells, waitingSummary } from "./map.ts";

const DAY = 86_400_000;
const now = Date.UTC(2026, 11, 19, 9);
const startOfDay = now - 9 * 3_600_000;

const stub = (s: string): StubTerm => ({ kind: "stub", slug: slug(s), name: s, deck: "Typography", sources: [] });
const authored = (s: string): AuthoredTerm => ({
  kind: "authored", slug: slug(s), name: s, deck: "Commerce backend", definition: "d", cues: ["a", "b"], sources: [],
});
const card = (id: string, due: number, stability: number, extra: Partial<CardRow> = {}, state: 1 | 2 = 2): CardRow => ({
  id, due, suspended: false, introducedAt: now - 30 * DAY, fsrs: { ...newCard(id, due, DEFAULT_SETTINGS), state, stability, dueAt: due }, ...extra,
});
const both = (s: string, due: number, a: number, b = a, extra: Partial<CardRow> = {}, state: 1 | 2 = 2) => [
  card(`${s}:recall`, due, a, extra, state),
  card(`${s}:explain`, due, b, extra, state),
];

describe("the map", () => {
  const terms = ["known", "half", "learning", "off", "untouched"].map(authored);
  const cards = [
    ...both("known", now + 5 * DAY, 40),
    ...both("half", now - DAY, 40, 4),
    ...both("learning", now + DAY, 1, 1, {}, 1),
    ...both("off", now - DAY, 40, 40, { suspended: true }),
  ];
  const items = nextItems({ terms, cards, settings: { ...DEFAULT_SETTINGS, enabledDecks: [] }, now, startOfDay });
  const cells = termCells(terms, cards, items);

  test("a term is known only when every card holds three weeks", () => {
    expect(cells.map((c) => c.level)).toEqual(["known", "review", "learning", "new", "new"]);
  });
  test("only terms in today's queue are waiting", () => {
    expect(cells.filter((c) => c.waiting).map((c) => c.term.name)).toEqual(["half"]);
  });
  test("each cell says where its term stands", () => {
    expect(cells.map((c) => cellStatus(c, now))).toEqual([
      "Known · due in 5d", "In review · due 1d ago", "Learning · due in 1d", "Suspended", "Not started",
    ]);
  });
});

describe("the summary", () => {
  const summary = (terms: (StubTerm | AuthoredTerm)[], cards: CardRow[], enabledDecks: string[] = []) =>
    waitingSummary(nextItems({ terms, cards, settings: { ...DEFAULT_SETTINGS, enabledDecks }, now, startOfDay }), now);

  test("counts due cards, and new material by term", () => {
    const terms = [stub("a"), stub("b"), authored("c")];
    expect(summary(terms, [card("a:explain", now - DAY, 4)], ["Typography", "Commerce backend"])).toBe("1 card due · 2 new terms");
  });
  test("counts both cards of one term", () => {
    expect(summary([authored("a"), authored("c")], both("a", now - DAY, 4), ["Commerce backend"])).toBe("2 cards due · 1 new term");
  });
  test("names the wait when the only card is a few minutes away", () => {
    expect(summary([stub("a")], [card("a:explain", now + 10 * 60_000, 1)])).toBe("1 card due in 10m");
  });
});
