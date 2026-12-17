// The API. Assets (the SPA) are served before this Worker runs, except /api/*.
import { BadRequest, cardIdParam, parseIntroduce, parseReview, parseSettings, parseSuspend, parseUndo } from "./parse.ts";
import { ensureSchema } from "./schema.ts";
import { getState, introduce, recordReview, saveSettings, setSuspended, undoReview } from "./store.ts";

const json = (body: unknown, status = 200) => Response.json(body, { status });

async function readJson(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    throw new BadRequest("body must be JSON");
  }
}

async function route(request: Request, db: D1Database): Promise<Response> {
  const { pathname } = new URL(request.url);
  const method = request.method;

  if (method === "GET" && pathname === "/api/state") return json(await getState(db));

  if (method !== "POST") return json({ error: "not found" }, 404);
  const body = await readJson(request);

  switch (pathname) {
    case "/api/introduce": {
      const { cardIds, at } = parseIntroduce(body);
      return json({ cards: await introduce(db, cardIds, at) });
    }
    case "/api/review":
      return json(await recordReview(db, parseReview(body)));
    case "/api/undo": {
      const result = await undoReview(db, parseUndo(body).reviewId);
      if (result.status === "not-latest") return json({ error: "only a card's latest review can be undone" }, 409);
      return json(result);
    }
    case "/api/settings":
      return json({ settings: await saveSettings(db, parseSettings(body)) });
  }

  const suspend = pathname.match(/^\/api\/cards\/([^/]+)\/suspend$/);
  if (suspend) {
    const id = cardIdParam(decodeURIComponent(suspend[1]), "card id");
    const card = await setSuspended(db, id, parseSuspend(body).suspended);
    return card ? json({ card }) : json({ error: "card not introduced yet" }, 404);
  }

  return json({ error: "not found" }, 404);
}

export default {
  async fetch(request, env) {
    try {
      await ensureSchema(env.DB);
      return await route(request, env.DB);
    } catch (e) {
      if (e instanceof BadRequest) return json({ error: e.message }, 400);
      console.error(e);
      return json({ error: "internal error" }, 500);
    }
  },
} satisfies ExportedHandler<Env>;
