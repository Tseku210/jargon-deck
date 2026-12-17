// Shapes shared by the Worker and the browser. No React, no content imports.

/** Again, Hard, Good, Easy. Same numbers as ts-fsrs's Rating. */
export type Grade = 1 | 2 | 3 | 4;
export const GRADES: readonly Grade[] = [1, 2, 3, 4];
export const GRADE_LABELS: Record<Grade, string> = { 1: "Again", 2: "Hard", 3: "Good", 4: "Easy" };

export type Settings = {
  /** New cards introduced per local day. */
  newPerDay: number;
  /** FSRS target probability of recall, 0.7 to 0.99. */
  desiredRetention: number;
  /** Decks that feed new cards. Due cards come back whatever this says. */
  enabledDecks: string[];
};

export const DEFAULT_SETTINGS: Settings = {
  newPerDay: 10,
  desiredRetention: 0.9,
  enabledDecks: ["Commerce backend"],
};

/**
 * The ts-fsrs card as stored in D1 and sent over the wire: the library's
 * card with its two Date fields as epoch milliseconds.
 * Parse and serialize it only in schedule.ts.
 */
export type StoredFsrs = {
  stability: number;
  stabilityFast: number;
  difficulty: number;
  /** 0 new, 1 learning, 2 review, 3 relearning. */
  state: 0 | 1 | 2 | 3;
  scheduleStatus: "new" | "learning" | "review";
  dueAt: number;
  lastReviewAt: number | null;
  cardId: string;
  reps: number;
  lapses: number;
  scheduledDays: number;
  learningStep: number;
};

/** One row of the cards table, as the API returns it. */
export type CardRow = {
  id: string;
  fsrs: StoredFsrs;
  /** Epoch ms. Always equals fsrs.dueAt. */
  due: number;
  introducedAt: number;
  suspended: boolean;
};

/** A card id is `${slug}:${kind}`. The Worker checks only this shape. */
export const CARD_ID_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*:(?:recall|explain)$/;
