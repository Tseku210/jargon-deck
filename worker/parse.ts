// Request-body parsers: the only place the API distrusts its input.
import { CARD_ID_PATTERN, type Grade, type Settings } from "../src/srs/model.ts";
import type { ReviewInput } from "./store.ts";

export class BadRequest extends Error {}

type Json = Record<string, unknown>;

const object = (v: unknown): Json => {
  if (typeof v !== "object" || v === null || Array.isArray(v)) throw new BadRequest("body must be a JSON object");
  return v as Json;
};

const time = (v: unknown, field: string): number => {
  if (typeof v !== "number" || !Number.isSafeInteger(v) || v <= 0) throw new BadRequest(`${field} must be epoch ms`);
  return v;
};

const reviewIdPattern = /^[A-Za-z0-9-]{8,64}$/;

export const cardIdParam = (v: unknown, field = "cardId"): string => {
  if (typeof v !== "string" || !CARD_ID_PATTERN.test(v)) throw new BadRequest(`${field} must look like slug:recall or slug:explain`);
  return v;
};

const reviewId = (v: unknown, field: string): string => {
  if (typeof v !== "string" || !reviewIdPattern.test(v)) throw new BadRequest(`${field} must be a uuid`);
  return v;
};

export function parseIntroduce(body: unknown): { cardIds: string[]; at: number } {
  const b = object(body);
  if (!Array.isArray(b.cardIds) || b.cardIds.length === 0 || b.cardIds.length > 50) {
    throw new BadRequest("cardIds must be a non-empty array of at most 50 ids");
  }
  return { cardIds: b.cardIds.map((id) => cardIdParam(id, "cardIds[]")), at: time(b.at, "at") };
}

export function parseReview(body: unknown): ReviewInput {
  const b = object(body);
  if (b.rating !== 1 && b.rating !== 2 && b.rating !== 3 && b.rating !== 4) throw new BadRequest("rating must be 1, 2, 3 or 4");
  if (b.answer !== undefined && b.answer !== null && (typeof b.answer !== "string" || b.answer.length > 4000)) {
    throw new BadRequest("answer must be a string of at most 4000 characters");
  }
  const answer = typeof b.answer === "string" && b.answer.trim() !== "" ? b.answer : null;
  return {
    id: reviewId(b.id, "id"),
    cardId: cardIdParam(b.cardId),
    rating: b.rating as Grade,
    reviewedAt: time(b.reviewedAt, "reviewedAt"),
    answer,
  };
}

export function parseUndo(body: unknown): { reviewId: string } {
  return { reviewId: reviewId(object(body).reviewId, "reviewId") };
}

export function parseSettings(body: unknown): Partial<Settings> {
  const b = object(body);
  const out: Partial<Settings> = {};
  if (b.newPerDay !== undefined) {
    if (!Number.isInteger(b.newPerDay) || (b.newPerDay as number) < 0 || (b.newPerDay as number) > 200) {
      throw new BadRequest("newPerDay must be an integer from 0 to 200");
    }
    out.newPerDay = b.newPerDay as number;
  }
  if (b.desiredRetention !== undefined) {
    const r = b.desiredRetention;
    if (typeof r !== "number" || !(r >= 0.7 && r <= 0.99)) throw new BadRequest("desiredRetention must be from 0.7 to 0.99");
    out.desiredRetention = r;
  }
  if (b.enabledDecks !== undefined) {
    const d = b.enabledDecks;
    if (!Array.isArray(d) || d.length > 100 || !d.every((x) => typeof x === "string" && x.length > 0 && x.length <= 100)) {
      throw new BadRequest("enabledDecks must be an array of deck names");
    }
    out.enabledDecks = [...new Set(d as string[])];
  }
  return out;
}

export function parseSuspend(body: unknown): { suspended: boolean } {
  const b = object(body);
  if (typeof b.suspended !== "boolean") throw new BadRequest("suspended must be a boolean");
  return { suspended: b.suspended };
}
