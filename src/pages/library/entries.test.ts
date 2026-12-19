import { describe, expect, test } from "vitest";
import { slug, type AuthoredTerm, type StubTerm } from "../../content/types.ts";
import { DEFAULT_SETTINGS, type CardRow } from "../../srs/model.ts";
import { newCard } from "../../srs/schedule.ts";
import { FILTER_KEYS, FILTERS, libraryEntries, matchEntries, type Filter } from "./entries.ts";

const DAY = 86_400_000;
const now = Date.UTC(2026, 11, 19, 9);

const stub = (s: string, name = s): StubTerm => ({ kind: "stub", slug: slug(s), name, deck: "Typography", sources: [] });
const authored = (s: string, extra: Partial<AuthoredTerm> = {}): AuthoredTerm => ({
  kind: "authored", slug: slug(s), name: s, deck: "Logic", definition: "d", cues: ["a", "b"], sources: [], ...extra,
});
const card = (id: string, due: number, suspended = false): CardRow => ({
  id, due, suspended, introducedAt: now - 9 * DAY, fsrs: { ...newCard(id, due, DEFAULT_SETTINGS), state: 2, dueAt: due },
});

describe("filters", () => {
  const terms = [authored("late"), stub("later"), stub("off"), stub("untouched")];
  const cards = [
    card("late:recall", now - DAY),
    card("late:explain", now + 3 * DAY),
    card("later:recall", now + 3 * DAY),
    card("later:explain", now + 3 * DAY),
    card("off:recall", now - DAY, true),
    card("off:explain", now - DAY, true),
  ];
  const entries = libraryEntries(terms, cards, now);
  const shown = (f: Filter) => entries.filter(FILTERS[f].test).map((e) => e.term.name);

  test("each filter keeps its own terms", () => {
    expect(Object.fromEntries(FILTER_KEYS.map((f) => [f, shown(f)]))).toEqual({
      all: ["late", "later", "off", "untouched"],
      due: ["late"],
      studying: ["late", "later"],
      new: ["untouched"],
      explained: ["late"],
      suspended: ["off"],
    });
  });

  test("a row says when its next card comes up, and nothing when none will", () => {
    expect(entries.map((e) => e.when)).toEqual(["due", "3d", null, null]);
  });
});

describe("search", () => {
  const entries = libraryEntries(
    [authored("Promise", { definition: "Eases the wait" }), stub("release", "Release easing"), stub("ease", "Ease-in"), authored("ATP", { aliases: ["Easel"] }), stub("gap", "Gap")],
    [],
    now,
  );
  const names = (q: string) => matchEntries(entries, q).map((e) => e.term.name);

  test("puts name matches before alias and definition matches", () => {
    expect(names(" EASE ")).toEqual(["Ease-in", "Release easing", "Promise", "ATP"]);
  });

  test("an empty search keeps everything in order", () => {
    expect(names("  ")).toEqual(["Promise", "Release easing", "Ease-in", "ATP", "Gap"]);
  });
});
