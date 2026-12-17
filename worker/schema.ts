// The D1 schema, applied by the Worker itself. `cf d1 migrations apply`
// needs a database UUID, and a local-only database has none, so the Worker
// runs the same migration file (every statement is IF NOT EXISTS) once per
// isolate. The file stays a valid migration for a remote database later.
import init from "../migrations/0001_init.sql?raw";

const statements = init
  .replace(/--.*$/gm, "")
  .split(";")
  .map((s) => s.trim())
  .filter(Boolean);

/** Create any missing table or index. Safe to run any number of times. */
export async function applySchema(db: D1Database): Promise<void> {
  await db.batch(statements.map((s) => db.prepare(s)));
}

let applied: Promise<void> | undefined;

/** applySchema, at most once per isolate (retried if it failed). */
export function ensureSchema(db: D1Database): Promise<void> {
  applied ??= applySchema(db).catch((e: unknown) => {
    applied = undefined;
    throw e;
  });
  return applied;
}
