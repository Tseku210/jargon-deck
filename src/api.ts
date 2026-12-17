// Typed calls to the Worker API.
import type { CardRow, Grade, Settings } from "./srs/model.ts";

export class ApiError extends Error {}

async function call<T>(path: string, body?: unknown): Promise<T> {
  let res: Response;
  try {
    res = await fetch(path, body === undefined ? undefined : {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    });
  } catch {
    throw new ApiError("Could not reach the server. Check the connection and try again.");
  }
  const data = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (!res.ok) throw new ApiError(data.error ?? `Request failed (${res.status})`);
  return data;
}

export type ReviewRequest = { id: string; cardId: string; rating: Grade; reviewedAt: number; answer: string | null };

export const api = {
  state: () => call<{ cards: CardRow[]; settings: Settings }>("/api/state"),
  introduce: (cardIds: string[], at: number) => call<{ cards: CardRow[] }>("/api/introduce", { cardIds, at }),
  review: (r: ReviewRequest) => call<{ card: CardRow; replayed: boolean }>("/api/review", r),
  undo: (reviewId: string) =>
    call<{ status: "undone"; card: CardRow } | { status: "gone" }>("/api/undo", { reviewId }),
  settings: (patch: Partial<Settings>) => call<{ settings: Settings }>("/api/settings", patch),
  suspend: (cardId: string, suspended: boolean) =>
    call<{ card: CardRow }>(`/api/cards/${encodeURIComponent(cardId)}/suspend`, { suspended }),
};
