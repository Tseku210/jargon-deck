// Per-term progress as the Library and term pages show it.
import { cardId, cardKindsFor, type Term } from "../content/types.ts";
import type { CardRow } from "./model.ts";

export type TermStatus = "new" | "learning" | "review" | "suspended";

export const STATUS_LABEL: Record<TermStatus, string> = {
  new: "New",
  learning: "Learning",
  review: "Review",
  suspended: "Suspended",
};

export function termProgress(term: Term, rows: Map<string, CardRow>): { status: TermStatus; nextDue: number | null } {
  const cards = cardKindsFor(term)
    .map((k) => rows.get(cardId(term.slug, k)))
    .filter((r) => r !== undefined);
  if (cards.length === 0) return { status: "new", nextDue: null };
  const active = cards.filter((c) => !c.suspended);
  if (active.length === 0) return { status: "suspended", nextDue: null };
  // FSRS states 0 and 1 are new and learning, 3 is relearning.
  const learning = active.some((c) => c.fsrs.state !== 2);
  return { status: learning ? "learning" : "review", nextDue: Math.min(...active.map((c) => c.due)) };
}
