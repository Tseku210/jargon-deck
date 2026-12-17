// The browser's copy of the progress in D1. Every write goes to the Worker
// first; the store takes the rows the Worker returns.
import { useSyncExternalStore } from "react";
import { api, type ReviewRequest } from "./api.ts";
import type { CardRow, Settings } from "./srs/model.ts";

export type Progress = { cards: CardRow[]; settings: Settings };
type StoreState = { status: "loading" } | { status: "error"; message: string } | ({ status: "ready" } & Progress);

let state: StoreState = { status: "loading" };
const listeners = new Set<() => void>();

const set = (next: StoreState) => {
  state = next;
  for (const l of listeners) l();
};

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

export const useStore = () => useSyncExternalStore(subscribe, () => state);

/** The loaded progress. Only call from screens rendered after loading. */
export const progress = (): Progress => {
  if (state.status !== "ready") throw new Error("progress read before it loaded");
  return state;
};

export async function load() {
  try {
    set({ status: "ready", ...(await api.state()) });
  } catch (e) {
    set({ status: "error", message: e instanceof Error ? e.message : String(e) });
  }
}

const putCards = (rows: CardRow[]) => {
  const p = progress();
  const byId = new Map(p.cards.map((c) => [c.id, c]));
  for (const r of rows) byId.set(r.id, r);
  set({ status: "ready", cards: [...byId.values()], settings: p.settings });
};

export async function introduce(cardIds: string[], at: number) {
  putCards((await api.introduce(cardIds, at)).cards);
}

export async function review(r: ReviewRequest) {
  putCards([(await api.review(r)).card]);
}

/** True if the review was undone, false if it was already gone. */
export async function undo(reviewId: string): Promise<boolean> {
  const res = await api.undo(reviewId);
  if (res.status === "gone") return false;
  putCards([res.card]);
  return true;
}

export async function saveSettings(patch: Partial<Settings>) {
  const { settings } = await api.settings(patch);
  set({ status: "ready", cards: progress().cards, settings });
}

export async function setSuspended(cardId: string, suspended: boolean) {
  putCards([(await api.suspend(cardId, suspended)).card]);
}
