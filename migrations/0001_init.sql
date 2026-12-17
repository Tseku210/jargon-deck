-- Review progress. Content (terms, cards' text) lives in the repo, not here.

CREATE TABLE IF NOT EXISTS cards (
  id TEXT PRIMARY KEY,               -- `${slug}:${kind}`
  fsrs TEXT NOT NULL,                -- ts-fsrs card JSON, dates as epoch ms
  due INTEGER NOT NULL,              -- epoch ms, always fsrs.dueAt
  introduced_at INTEGER NOT NULL,    -- epoch ms
  suspended INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS reviews (
  id TEXT PRIMARY KEY,               -- client-generated uuid: the idempotency key
  card_id TEXT NOT NULL,
  rating INTEGER NOT NULL,
  reviewed_at INTEGER NOT NULL,
  answer TEXT,
  card_before TEXT                   -- fsrs JSON before this review, for undo
);

CREATE INDEX IF NOT EXISTS reviews_by_card ON reviews (card_id, reviewed_at);

CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL                -- JSON
);
