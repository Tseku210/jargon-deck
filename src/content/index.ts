import { aiforuiTerms } from "./aiforui.ts";
import type { AuthoredTerm, Slug, Term } from "./types.ts";

// Every term file, default export. Demo files stay out: their default exports are components, not terms.
const authored = Object.values(
  import.meta.glob<AuthoredTerm>(["./terms/*.tsx", "!./terms/*.demo.tsx"], { eager: true, import: "default" }),
);

const authoredSlugs = new Set(authored.map((t) => t.slug));

/** Authored terms first, then the aiforui stubs. An authored term replaces the stub with its slug. */
export const terms: Term[] = [...authored, ...aiforuiTerms.filter((t) => !authoredSlugs.has(t.slug))];

const bySlug = new Map(terms.map((t) => [t.slug as string, t]));
export const termBySlug = (s: string): Term | undefined => bySlug.get(s as Slug);

/** Deck names in registry order. */
export const decks: string[] = [...new Set(terms.map((t) => t.deck))];

/** The deck name without "aiforui / ", unless one of your own decks already has the short name. */
export const deckLabel = (deck: string): string => {
  const short = deck.replace("aiforui / ", "");
  return short !== deck && decks.includes(short) ? deck : short;
};
