// What the Library lists: each term with its progress, and the search and filters over them.
import type { Term } from "../../content/types.ts";
import type { CardRow } from "../../srs/model.ts";
import { formatInterval } from "../../srs/schedule.ts";
import { termProgress, type TermStatus } from "../../srs/status.ts";

export type Entry = {
  term: Term;
  status: TermStatus;
  due: boolean;
  /** "due", or the time until the next review ("3d"). Null when nothing is scheduled. */
  when: string | null;
};

export function libraryEntries(terms: Term[], cards: CardRow[], now: number): Entry[] {
  const rows = new Map(cards.map((c) => [c.id, c]));
  return terms.map((term) => {
    const { status, nextDue } = termProgress(term, rows);
    const due = nextDue !== null && nextDue <= now;
    return { term, status, due, when: nextDue === null ? null : due ? "due" : formatInterval(nextDue - now) };
  });
}

export const FILTERS = {
  all: { label: "All", test: () => true, empty: "" },
  due: { label: "Due", test: (e: Entry) => e.due, empty: "Nothing is due." },
  studying: { label: "Studying", test: (e: Entry) => e.status === "learning" || e.status === "review", empty: "You are not studying any terms yet." },
  new: { label: "New", test: (e: Entry) => e.status === "new", empty: "You have started every term." },
  explained: { label: "Explained", test: (e: Entry) => e.term.kind === "authored", empty: "No term has an explanation yet." },
  suspended: { label: "Suspended", test: (e: Entry) => e.status === "suspended", empty: "No suspended terms." },
} as const satisfies Record<string, { label: string; test: (e: Entry) => boolean; empty: string }>;
export type Filter = keyof typeof FILTERS;
export const FILTER_KEYS = Object.keys(FILTERS) as Filter[];

const searchText = ({ term: t }: Entry) =>
  [t.name, ...(t.kind === "authored" ? [...(t.aliases ?? []), t.definition] : [])].join(" ").toLowerCase();

/** Names that start with the query, then names that contain it, then aliases and definitions. */
export function matchEntries(entries: Entry[], query: string): Entry[] {
  const q = query.trim().toLowerCase();
  if (!q) return entries;
  const rank = (e: Entry) => {
    const at = e.term.name.toLowerCase().indexOf(q);
    return at === 0 ? 0 : at > 0 ? 1 : 2;
  };
  return entries.filter((e) => searchText(e).includes(q)).sort((a, b) => rank(a) - rank(b));
}
