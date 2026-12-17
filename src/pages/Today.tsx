import { terms } from "../content/index.ts";
import { useNow } from "../hooks.ts";
import { Link } from "../router.tsx";
import { nextItems } from "../srs/queue.ts";
import { progress } from "../store.ts";
import { relativeDue, startOfLocalDay } from "../time.ts";

export function TodayPage() {
  const { cards, settings } = progress();
  const now = useNow();
  const items = nextItems({ terms, cards, settings, now, startOfDay: startOfLocalDay(now) });

  let due = 0;
  let fresh = 0;
  for (const i of items) {
    if (i.type === "learn") fresh += i.cardIds.length;
    else if (i.row === null) fresh += 1;
    else if (i.row.due <= now) due += 1;
  }
  const upcoming = cards.filter((c) => !c.suspended && c.due > now).map((c) => c.due);
  const nextDue = upcoming.length > 0 ? Math.min(...upcoming) : null;

  return (
    <div className="today">
      <h1>Today</h1>
      <dl className="stats big">
        <div>
          <dt>Due</dt>
          <dd>{due}</dd>
        </div>
        <div>
          <dt>New</dt>
          <dd>{fresh}</dd>
        </div>
      </dl>
      {items.length > 0 ? (
        <Link className="button primary large" href="/review">
          Start
        </Link>
      ) : (
        <p className="hint">
          {nextDue ? `All done. The next card is due ${relativeDue(nextDue, now)}.` : "Nothing to study."} Enable more decks
          in the <Link href="/terms">Library</Link>.
        </p>
      )}
    </div>
  );
}
