// Perceived latency, felt rather than watched: like the same photo in two apps that both take 1.2 s to save.
import { HeartIcon } from "@phosphor-icons/react";
import { useEffect, useRef, useState } from "react";
import { Button } from "../../demo-kit";

const SERVER = 1200;
/** After this long with no reaction, a person starts to wonder whether the click worked. */
const DOUBT = 400;

/** One app: a post with a heart. `instant` decides whether the heart waits for the server. */
function App({ title, instant }: { title: string; instant: boolean }) {
  const [clickedAt, setClickedAt] = useState<number | null>(null);
  const [now, setNow] = useState(0);
  const raf = useRef(0);
  useEffect(() => () => cancelAnimationFrame(raf.current), []);

  const click = () => {
    if (clickedAt !== null) return;
    const start = performance.now();
    setClickedAt(start);
    setNow(start);
    const frame = (n: number) => {
      setNow(n);
      if (n - start < SERVER) raf.current = requestAnimationFrame(frame);
    };
    raf.current = requestAnimationFrame(frame);
  };

  const clicked = clickedAt !== null;
  const waited = clicked ? Math.min(Math.max(0, now - clickedAt), SERVER) : 0;
  const saved = clicked && waited >= SERVER;
  const reacted = instant ? clicked : saved;
  const doubting = !reacted && clicked && waited > DOUBT;

  return (
    <section className="flex min-w-0 flex-col gap-3 border border-border-default bg-surface-raised p-3" aria-label={title}>
      <span className="font-mono text-caption text-content-secondary">{title}</span>
      <div className="flex items-center justify-between gap-2">
        <span className="truncate text-body text-content-primary">Your friend’s photo</span>
        <Button onClick={click} pressed={reacted} label={`Like the photo in the app that ${title.toLowerCase()}`}>
          <HeartIcon weight={reacted ? "fill" : "regular"} className={reacted ? "text-accent" : "text-content-secondary"} aria-hidden="true" />
        </Button>
      </div>
      {/* Announce the state, not the ticking number. */}
      <span className="sr-only" aria-live="polite">
        {!clicked ? "" : reacted ? `Liked. ${instant ? "Instantly." : "After 1.2 seconds."}` : "Waiting for the server."}
      </span>
      <div className="flex min-h-12 flex-col text-caption" aria-hidden="true">
        {!clicked && <span className="text-content-tertiary">Click the heart.</span>}
        {clicked && (
          <span className={reacted ? "text-content-primary" : "text-content-secondary"}>
            {reacted ? "Reacted after " : "Nothing yet… "}
            <strong className="font-mono tabular-nums">{((reacted ? (instant ? 0 : SERVER) : waited) / 1000).toFixed(2)}s</strong>
          </span>
        )}
        {doubting && <span className="text-danger">…did that work?</span>}
        {instant && clicked && <span className="text-content-tertiary">{saved ? "Saved." : "Saving in the background…"}</span>}
      </div>
    </section>
  );
}

export default function PerceivedLatencyDemo() {
  // A new run remounts both apps, which clears them.
  const [run, setRun] = useState(0);
  return (
    <div className="flex flex-col gap-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <App key={`wait-${run}`} title="Waits for the server" instant={false} />
        <App key={`now-${run}`} title="Reacts at once" instant />
      </div>
      <div>
        <Button onClick={() => setRun((r) => r + 1)}>Reset</Button>
      </div>
    </div>
  );
}
