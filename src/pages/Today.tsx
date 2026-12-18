import { useHotkey } from "@tanstack/react-hotkeys";
import { buttonVariants } from "@/components/ui/button";
import { KeyHint } from "@/components/ui/key-hint";
import { terms } from "../content/index.ts";
import { useNow } from "../hooks.ts";
import { Link, navigate } from "../router.tsx";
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

  useHotkey("Enter", () => navigate("/review"), { enabled: items.length > 0, meta: { name: "Start review", group: "Today" } });

  return (
    <div className="flex flex-col gap-8">
      <h1 className="text-title">Today</h1>
      <dl className="grid grid-cols-2 gap-px border border-border-default bg-border-default sm:max-w-sm">
        {[
          ["Due", due],
          ["New", fresh],
        ].map(([label, value]) => (
          <div key={label} className="flex flex-col gap-1 bg-surface-page p-4">
            <dt className="font-mono text-caption text-content-tertiary uppercase">{label}</dt>
            <dd className="font-mono text-display tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>
      {items.length > 0 ? (
        <div>
          <Link href="/review" data-slot="button" className={buttonVariants({ size: "lg" })} aria-keyshortcuts="Enter">
            <KeyHint keys="Enter">Start</KeyHint>
          </Link>
        </div>
      ) : (
        <p className="font-sans text-content-secondary">
          {nextDue ? `All done. The next card is due ${relativeDue(nextDue, now)}.` : "Nothing to study."} Turn on more decks in the{" "}
          <Link href="/terms" className="text-accent underline-offset-4 hover:underline">
            Library
          </Link>
          .
        </p>
      )}
    </div>
  );
}
