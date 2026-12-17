import { env, exports } from "cloudflare:workers";
import { beforeEach, describe, expect, test } from "vitest";
import type { CardRow } from "../src/srs/model.ts";
import { applySchema } from "./schema.ts";

const MINUTE = 60_000;
const t0 = Date.UTC(2026, 11, 17, 9);

const post = (path: string, body: unknown) =>
  exports.default.fetch(`https://termdeck.test${path}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });

const reviewCount = async (cardId: string) =>
  (await env.DB.prepare("SELECT COUNT(*) AS n FROM reviews WHERE card_id = ?").bind(cardId).first<{ n: number }>())!.n;

beforeEach(() => applySchema(env.DB));

describe("POST /api/review", () => {
  test("replaying a review id changes nothing, even with another rating", async () => {
    await post("/api/introduce", { cardIds: ["replay:recall"], at: t0 });
    const review = { id: "11111111-1111-4111-8111-111111111111", cardId: "replay:recall", reviewedAt: t0 + MINUTE };

    const first = await post("/api/review", { ...review, rating: 3 });
    expect(first.status).toBe(200);
    const firstBody = (await first.json()) as { card: CardRow; replayed: boolean };
    expect(firstBody.replayed).toBe(false);
    expect(firstBody.card.due).toBe(t0 + 11 * MINUTE);

    const again = await post("/api/review", { ...review, rating: 1, reviewedAt: t0 + 2 * MINUTE });
    expect(again.status).toBe(200);
    expect(await again.json()).toEqual({ card: firstBody.card, replayed: true });
    expect(await reviewCount("replay:recall")).toBe(1);
  });

  test("a card with no row is introduced by its first grade", async () => {
    const res = await post("/api/review", {
      id: "22222222-2222-4222-8222-222222222222",
      cardId: "aiforui-kerning:explain",
      rating: 1,
      reviewedAt: t0,
      answer: "space between letters",
    });
    const { card } = (await res.json()) as { card: CardRow };
    expect(card).toMatchObject({ id: "aiforui-kerning:explain", introducedAt: t0, due: t0 + MINUTE });
    const saved = await env.DB.prepare("SELECT answer FROM reviews WHERE id = ?")
      .bind("22222222-2222-4222-8222-222222222222")
      .first<{ answer: string }>();
    expect(saved?.answer).toBe("space between letters");
  });

  test("rejects a malformed body", async () => {
    const res = await post("/api/review", { id: "x", cardId: "nope", rating: 7, reviewedAt: "now" });
    expect(res.status).toBe(400);
  });
});

describe("POST /api/undo", () => {
  test("restores the card and forgets the review, only for the latest review", async () => {
    await post("/api/introduce", { cardIds: ["undo:recall"], at: t0 });
    const introduced = ((await (await exports.default.fetch("https://termdeck.test/api/state")).json()) as {
      cards: CardRow[];
    }).cards.find((c) => c.id === "undo:recall")!;
    const r1 = { id: "33333333-3333-4333-8333-333333333333", cardId: "undo:recall", rating: 3, reviewedAt: t0 };
    const r2 = { id: "44444444-4444-4444-8444-444444444444", cardId: "undo:recall", rating: 3, reviewedAt: t0 + 10 * MINUTE };
    await post("/api/review", r1);
    const afterFirst = ((await (await post("/api/review", r2)).json()) as { card: CardRow }).card;
    expect(afterFirst.due).toBeGreaterThan(introduced.due);

    expect((await post("/api/undo", { reviewId: r1.id })).status).toBe(409);

    const undone2 = (await (await post("/api/undo", { reviewId: r2.id })).json()) as { card: CardRow };
    expect(undone2.card.due).toBe(t0 + 10 * MINUTE);
    const undone1 = (await (await post("/api/undo", { reviewId: r1.id })).json()) as { card: CardRow };
    expect(undone1.card).toEqual(introduced);
    expect(await reviewCount("undo:recall")).toBe(0);

    expect(await (await post("/api/undo", { reviewId: r1.id })).json()).toEqual({ status: "gone" });
  });
});

test("settings fall back to defaults and merge partial updates", async () => {
  const res = await post("/api/settings", { newPerDay: 4 });
  expect(await res.json()).toEqual({
    settings: { newPerDay: 4, desiredRetention: 0.9, enabledDecks: ["Commerce backend"] },
  });
  expect((await post("/api/settings", { desiredRetention: 2 })).status).toBe(400);
});

test("suspend toggles an introduced card and 404s for an unknown one", async () => {
  await post("/api/introduce", { cardIds: ["susp:explain"], at: t0 });
  const res = await post("/api/cards/susp:explain/suspend", { suspended: true });
  expect(((await res.json()) as { card: CardRow }).card.suspended).toBe(true);
  expect((await post("/api/cards/never:explain/suspend", { suspended: true })).status).toBe(404);
});
