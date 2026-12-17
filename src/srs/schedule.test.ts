import { describe, expect, test } from "vitest";
import { DEFAULT_SETTINGS } from "./model.ts";
import { newCard, preview, review } from "./schedule.ts";

const now = Date.UTC(2026, 11, 17, 9);
const MINUTE = 60_000;

describe("review", () => {
  test("a new card graded Good is due later than one graded Again", () => {
    const card = newCard("atp:recall", now, DEFAULT_SETTINGS);
    const again = review(card, 1, now, DEFAULT_SETTINGS);
    const good = review(card, 3, now, DEFAULT_SETTINGS);
    expect(good.due).toBeGreaterThan(again.due);
  });

  test("a new card comes back within the session on its learning steps", () => {
    const card = newCard("atp:recall", now, DEFAULT_SETTINGS);
    expect(review(card, 1, now, DEFAULT_SETTINGS).due).toBe(now + 1 * MINUTE);
    expect(review(card, 3, now, DEFAULT_SETTINGS).due).toBe(now + 10 * MINUTE);
  });

  test("passing the last learning step schedules the card days out", () => {
    const first = review(newCard("atp:recall", now, DEFAULT_SETTINGS), 3, now, DEFAULT_SETTINGS);
    const second = review(first.card, 3, first.due, DEFAULT_SETTINGS);
    expect(second.due - first.due).toBeGreaterThan(24 * 60 * MINUTE);
  });

  test("a stored card survives a JSON round trip", () => {
    const first = review(newCard("atp:recall", now, DEFAULT_SETTINGS), 3, now, DEFAULT_SETTINGS);
    const stored = JSON.parse(JSON.stringify(first.card));
    expect(review(stored, 3, first.due, DEFAULT_SETTINGS)).toEqual(review(first.card, 3, first.due, DEFAULT_SETTINGS));
  });
});

test("preview labels each grade with its interval", () => {
  expect(preview(newCard("atp:recall", now, DEFAULT_SETTINGS), now, DEFAULT_SETTINGS)).toEqual({
    1: "1m",
    2: "6m",
    3: "10m",
    4: expect.stringMatching(/^\d+(d|mo)$/), // Easy skips the steps
  });
});
