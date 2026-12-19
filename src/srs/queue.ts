// What to study next. Pure: the caller passes `now` and the start of the
// user's local day (computed in the browser, never UTC).
import { cardId, cardKindsFor, type AuthoredTerm, type CardId, type CardKind, type Term } from "../content/types.ts";
import type { CardRow, Settings } from "./model.ts";

export type QueueItem =
  /** A new authored term: show the Learn screen, then introduce `cardIds`. */
  | { type: "learn"; term: AuthoredTerm; cardIds: CardId[] }
  /** A card to answer. `row` is null for a new card that has no Learn screen. */
  | { type: "card"; term: Term; kind: CardKind; id: CardId; row: CardRow | null };

export type QueueInput = {
  terms: Term[];
  cards: CardRow[];
  settings: Settings;
  now: number;
  startOfDay: number;
};

/** Anki's learn-ahead limit: with nothing due, show a card due this soon. */
export const LEARN_AHEAD_MS = 20 * 60_000;

/** How many more terms today's limit lets in, counting those already waiting. */
export function newTermsLeft({ cards, settings, startOfDay }: Pick<QueueInput, "cards" | "settings" | "startOfDay">): number {
  const introduced = new Set(cards.filter((c) => c.introducedAt >= startOfDay).map((c) => c.id.slice(0, c.id.lastIndexOf(":"))));
  return Math.max(0, settings.newPerDay - introduced.size);
}

/**
 * The session's next items, in order: due cards interleaved across decks,
 * then new cards within today's budget, then (only when both are empty)
 * the first card due within the learn-ahead limit.
 */
export function nextItems({ terms, cards, settings, now, startOfDay }: QueueInput): QueueItem[] {
  const rows = new Map(cards.map((c) => [c.id, c]));
  const cardsOf = (t: Term) => cardKindsFor(t).map((kind) => ({ kind, id: cardId(t.slug, kind) }));

  type Introduced = Extract<QueueItem, { type: "card" }> & { row: CardRow };
  const live: Introduced[] = [];
  for (const term of terms) {
    for (const { kind, id } of cardsOf(term)) {
      const row = rows.get(id);
      if (row && !row.suspended) live.push({ type: "card", term, kind, id, row });
    }
  }
  const dueAt = (i: Introduced) => i.row.due;

  const due = interleaveByDeck(live.filter((i) => dueAt(i) <= now).sort((a, b) => dueAt(a) - dueAt(b)));

  // The budget counts terms, not cards: a term's cards are introduced together.
  let budget = newTermsLeft({ cards, settings, startOfDay });
  const enabled = new Set(settings.enabledDecks);
  const fresh: QueueItem[] = [];
  for (const term of terms) {
    if (budget <= 0) break;
    if (!enabled.has(term.deck)) continue;
    const unseen = cardsOf(term).filter(({ id }) => !rows.has(id));
    if (unseen.length === 0) continue;
    budget -= 1;
    if (term.kind === "authored" && unseen.length === cardsOf(term).length) {
      fresh.push({ type: "learn", term, cardIds: unseen.map((c) => c.id) });
    } else {
      for (const { kind, id } of unseen) fresh.push({ type: "card", term, kind, id, row: null });
    }
  }

  if (due.length > 0 || fresh.length > 0) return [...due, ...fresh];

  const soon = live
    .filter((i) => dueAt(i) > now && dueAt(i) <= now + LEARN_AHEAD_MS)
    .sort((a, b) => dueAt(a) - dueAt(b));
  return soon.slice(0, 1);
}

/** Round-robin across decks, keeping each deck's own order. */
function interleaveByDeck<T extends { term: Term }>(items: T[]): T[] {
  const byDeck = new Map<string, T[]>();
  for (const i of items) {
    const list = byDeck.get(i.term.deck) ?? [];
    list.push(i);
    byDeck.set(i.term.deck, list);
  }
  const lanes = [...byDeck.values()];
  const out: T[] = [];
  for (let round = 0; out.length < items.length; round++) {
    for (const lane of lanes) if (round < lane.length) out.push(lane[round]);
  }
  return out;
}
