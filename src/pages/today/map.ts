// What Today shows: every term as one cell, and what is waiting.
import { cardId, cardKindsFor, type Term } from "../../content/types.ts";
import type { CardRow } from "../../srs/model.ts";
import type { QueueItem } from "../../srs/queue.ts";
import { termProgress } from "../../srs/status.ts";
import { relativeDue } from "../../time.ts";

export const LEVELS = {
  new: "Not started",
  learning: "Learning",
  review: "In review",
  known: "Known",
} as const;
export type Level = keyof typeof LEVELS;

/** A term is known once each of its cards would hold this many days. */
export const KNOWN_DAYS = 21;

export type Cell = { term: Term; level: Level; suspended: boolean; waiting: boolean; nextDue: number | null };

export function termCells(terms: Term[], cards: CardRow[], items: QueueItem[]): Cell[] {
  const rows = new Map(cards.map((c) => [c.id, c]));
  const queued = new Set(items.map((i) => i.term.slug));
  return terms.map((term) => {
    const { status, nextDue } = termProgress(term, rows);
    const holds = cardKindsFor(term).every((kind) => {
      const row = rows.get(cardId(term.slug, kind));
      return !row || row.suspended || row.fsrs.stability >= KNOWN_DAYS;
    });
    const level: Level = status === "suspended" ? "new" : status === "review" && holds ? "known" : status;
    return { term, level, suspended: status === "suspended", waiting: queued.has(term.slug), nextDue };
  });
}

export function cellStatus({ level, suspended, waiting, nextDue }: Cell, now: number): string {
  if (suspended) return "Suspended";
  if (level === "new") return waiting ? "New today" : LEVELS.new;
  return nextDue === null ? LEVELS[level] : `${LEVELS[level]} · due ${relativeDue(nextDue, now)}`;
}

export const plural = (n: number, one: string) => `${n} ${n === 1 ? one : `${one}s`}`;

/** "16 cards due · 5 new terms". New is counted in terms, like the daily limit in Settings. */
export function waitingSummary(items: QueueItem[], now: number): string {
  let due = 0;
  let soon: number | null = null;
  const fresh = new Set<string>();
  for (const i of items) {
    if (i.type === "learn" || i.row === null) fresh.add(i.term.slug);
    else if (i.row.due <= now) due += 1;
    else soon = i.row.due;
  }
  if (due === 0 && fresh.size === 0) return soon === null ? "Nothing waiting" : `1 card due ${relativeDue(soon, now)}`;
  return [due > 0 && `${plural(due, "card")} due`, fresh.size > 0 && plural(fresh.size, "new term")].filter(Boolean).join(" · ");
}
