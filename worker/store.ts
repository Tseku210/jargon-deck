// D1 reads and writes. Inputs are already validated by the HTTP layer.
import { DEFAULT_SETTINGS, type CardRow, type Grade, type Settings, type StoredFsrs } from "../src/srs/model.ts";
import { newCard, review as schedule } from "../src/srs/schedule.ts";

type CardRecord = { id: string; fsrs: string; due: number; introduced_at: number; suspended: number };

const toCard = (r: CardRecord): CardRow => ({
  id: r.id,
  fsrs: JSON.parse(r.fsrs) as StoredFsrs,
  due: r.due,
  introducedAt: r.introduced_at,
  suspended: r.suspended === 1,
});

export async function getCard(db: D1Database, id: string): Promise<CardRow | null> {
  const r = await db.prepare("SELECT * FROM cards WHERE id = ?").bind(id).first<CardRecord>();
  return r ? toCard(r) : null;
}

export async function getSettings(db: D1Database): Promise<Settings> {
  const { results } = await db.prepare("SELECT key, value FROM settings").all<{ key: string; value: string }>();
  const stored = Object.fromEntries(results.map((r) => [r.key, JSON.parse(r.value)]));
  return { ...DEFAULT_SETTINGS, ...stored };
}

export async function saveSettings(db: D1Database, patch: Partial<Settings>): Promise<Settings> {
  const entries = Object.entries(patch);
  if (entries.length > 0) {
    await db.batch(
      entries.map(([key, value]) =>
        db
          .prepare("INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT (key) DO UPDATE SET value = excluded.value")
          .bind(key, JSON.stringify(value)),
      ),
    );
  }
  return getSettings(db);
}

export async function getState(db: D1Database): Promise<{ cards: CardRow[]; settings: Settings }> {
  const [{ results }, settings] = await Promise.all([
    db.prepare("SELECT * FROM cards").all<CardRecord>(),
    getSettings(db),
  ]);
  return { cards: results.map(toCard), settings };
}

/** Create rows for cards not seen before, due at `at`. Existing rows are left alone. */
export async function introduce(db: D1Database, cardIds: string[], at: number): Promise<CardRow[]> {
  const settings = await getSettings(db);
  await db.batch(
    cardIds.map((id) => {
      const fsrs = newCard(id, at, settings);
      return db
        .prepare("INSERT OR IGNORE INTO cards (id, fsrs, due, introduced_at) VALUES (?, ?, ?, ?)")
        .bind(id, JSON.stringify(fsrs), fsrs.dueAt, at);
    }),
  );
  const rows = await Promise.all(cardIds.map((id) => getCard(db, id)));
  return rows.filter((r) => r !== null);
}

export type ReviewInput = { id: string; cardId: string; rating: Grade; reviewedAt: number; answer: string | null };

/**
 * Record one grade and reschedule its card in one batch. The review id is an
 * idempotency key: a replay hits the primary key, the batch rolls back, and
 * the card is returned as it is.
 */
export async function recordReview(db: D1Database, r: ReviewInput): Promise<{ card: CardRow; replayed: boolean }> {
  const settings = await getSettings(db);
  const current = await getCard(db, r.cardId);
  // A card with no Learn screen (a stub) is introduced by its first grade.
  const before = current?.fsrs ?? newCard(r.cardId, r.reviewedAt, settings);
  const next = schedule(before, r.rating, r.reviewedAt, settings);
  try {
    await db.batch([
      db
        .prepare(
          "INSERT INTO reviews (id, card_id, rating, reviewed_at, answer, card_before) VALUES (?, ?, ?, ?, ?, ?)",
        )
        .bind(r.id, r.cardId, r.rating, r.reviewedAt, r.answer, JSON.stringify(before)),
      db
        .prepare(
          `INSERT INTO cards (id, fsrs, due, introduced_at) VALUES (?, ?, ?, ?)
           ON CONFLICT (id) DO UPDATE SET fsrs = excluded.fsrs, due = excluded.due`,
        )
        .bind(r.cardId, JSON.stringify(next.card), next.due, r.reviewedAt),
    ]);
  } catch (e) {
    const prior = await db.prepare("SELECT card_id FROM reviews WHERE id = ?").bind(r.id).first<{ card_id: string }>();
    if (!prior) throw e;
    const card = await getCard(db, prior.card_id);
    if (!card) throw e;
    return { card, replayed: true };
  }
  return { card: (await getCard(db, r.cardId))!, replayed: false };
}

export type UndoResult =
  | { status: "undone"; card: CardRow }
  | { status: "gone" }
  | { status: "not-latest" };

/** Put a card back as it was before `reviewId`, if that is the card's latest review. */
export async function undoReview(db: D1Database, reviewId: string): Promise<UndoResult> {
  const rev = await db
    .prepare("SELECT card_id, card_before FROM reviews WHERE id = ?")
    .bind(reviewId)
    .first<{ card_id: string; card_before: string | null }>();
  if (!rev || rev.card_before === null) return { status: "gone" };
  const latest = await db
    .prepare("SELECT id FROM reviews WHERE card_id = ? ORDER BY reviewed_at DESC, rowid DESC LIMIT 1")
    .bind(rev.card_id)
    .first<{ id: string }>();
  if (latest?.id !== reviewId) return { status: "not-latest" };
  const before = JSON.parse(rev.card_before) as StoredFsrs;
  await db.batch([
    db.prepare("UPDATE cards SET fsrs = ?, due = ? WHERE id = ?").bind(rev.card_before, before.dueAt, rev.card_id),
    db.prepare("DELETE FROM reviews WHERE id = ?").bind(reviewId),
  ]);
  return { status: "undone", card: (await getCard(db, rev.card_id))! };
}

export async function setSuspended(db: D1Database, id: string, suspended: boolean): Promise<CardRow | null> {
  await db.prepare("UPDATE cards SET suspended = ? WHERE id = ?").bind(suspended ? 1 : 0, id).run();
  return getCard(db, id);
}
