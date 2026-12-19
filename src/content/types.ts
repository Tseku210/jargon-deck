import type { ComponentType } from "react";

/** Stable id of a term. Never rename one: review history is keyed by it. */
export type Slug = string & { readonly __brand: "Slug" };
export const slug = (s: string) => s as Slug;

export type Source = { label: string; url: string };

/**
 * A term with an original explanation and, usually, an interactive demo.
 * One file per term in src/content/terms/<slug>.tsx.
 */
export type AuthoredTerm = {
  kind: "authored";
  slug: Slug;
  name: string;
  /** Short forms that also count as the answer, e.g. "ATP". */
  aliases?: string[];
  deck: string;
  /** One or two plain sentences. */
  definition: string;
  /**
   * One everyday situation that shows the definition with real numbers or names. Shown under the
   * definition on the answer side, never on the question side: it would give the answer away.
   */
  example?: string;
  /**
   * Situations in plain words that call for this term, written like the
   * thing you would notice or say before you knew the word. The review
   * front shows one at random, so write at least two.
   */
  cues: string[];
  /** Where this shows up in your own work: names, files, flows. */
  mine?: string;
  /** A prompt you could give an agent once you know the term. */
  askAgent?: string;
  sources: Source[];
  /**
   * The demo, imported directly by the term file: a lazy one changes height as it arrives and
   * pushes the text below it down. Either a loop (the demo file renders demo-kit's
   * <LoopPlayer>, which captions itself) or an interactive mock with a control to move.
   */
  Demo?: ComponentType;
  /** One line under an interactive demo: what to notice. A loop has no caption here; its beats are. */
  demoCaption?: string;
};

/**
 * A term known only by name, with a link to an outside explanation
 * (for now aiforui.dev). Upgrade it to an AuthoredTerm by writing a
 * term file with the same slug.
 */
export type StubTerm = {
  kind: "stub";
  slug: Slug;
  name: string;
  deck: string;
  sources: Source[];
};

export type Term = AuthoredTerm | StubTerm;

/**
 * The two directions a term is tested in.
 * - recall: a cue is shown, you produce the term (needs cues, so authored only).
 * - explain: the term is shown, you explain it and give an example.
 */
export type CardKind = "recall" | "explain";

export type CardId = `${string}:${CardKind}`;
export const cardId = (s: Slug, k: CardKind): CardId => `${s}:${k}`;

export const cardKindsFor = (t: Term): CardKind[] =>
  t.kind === "authored" ? ["recall", "explain"] : ["explain"];
