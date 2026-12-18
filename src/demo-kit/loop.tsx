// A demo that plays by itself: a short scene in captioned beats that loops, with pause, replay and
// a step bar to jump between beats. Decided in notes/decisions/2026-12-18-term-demos.md.
import { useEffect, useRef, useState, type ComponentType, type ReactNode } from "react";
import "./demo-kit.css";
import { Button } from "./index.tsx";

/** One caption in a loop, shown from `at` (ms) until the next one starts. */
export type Beat = { at: number; says: string };

export type Loop = {
  /** Full loop length in ms, the hold on the last beat included. */
  length: number;
  beats: Beat[];
  /** The whole loop in words, for screen readers. */
  summary: string;
  /** Draws the moment `t` ms into the loop. No state: the same `t` always draws the same frame. */
  Scene: ComponentType<{ t: number }>;
};

/** 0 before `a`, 1 after `b`, linear between. */
export const ramp = (t: number, a: number, b: number) => Math.min(1, Math.max(0, (t - a) / (b - a)));
export const easeOut = (x: number) => 1 - (1 - x) ** 3;
export const easeInOut = (x: number) => (x < 0.5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2);

/** A value that ticks up into place when it changes. */
export function Tick({ value, className }: { value: ReactNode; className?: string }) {
  return (
    <span key={String(value)} className={`demo-tick inline-block ${className ?? ""}`}>
      {value}
    </span>
  );
}

/** Where each beat ends: the next beat's start, or the loop's end. */
const ends = (beats: Beat[], length: number) => beats.map((_, n) => beats[n + 1]?.at ?? length);

/**
 * A clock that runs from 0 to `length` and starts over. Pauses while off-screen or in a background
 * tab. Under reduced motion it never runs: it shows the settled end of a beat, one at a time.
 */
function useLoopClock(length: number, beats: Beat[]) {
  const [reduced] = useState(() => matchMedia("(prefers-reduced-motion: reduce)").matches);
  const settle = (n: number) => ends(beats, length)[n] - 1;
  const ref = useRef<HTMLDivElement>(null);
  const [t, setT] = useState(() => (reduced ? settle(beats.length - 1) : 0));
  const [playing, setPlaying] = useState(!reduced);
  const [onScreen, setOnScreen] = useState(true);
  const [pageShown, setPageShown] = useState(true);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setOnScreen(e.isIntersecting));
    io.observe(el);
    const vis = () => setPageShown(document.visibilityState === "visible");
    document.addEventListener("visibilitychange", vis);
    return () => {
      io.disconnect();
      document.removeEventListener("visibilitychange", vis);
    };
  }, []);

  useEffect(() => {
    if (!playing || !onScreen || !pageShown) return;
    // Time starts at the first frame: a frame's timestamp can be earlier than a performance.now() read just before it.
    let prev: number | null = null;
    let raf = 0;
    const frame = (now: number) => {
      const dt = prev === null ? 0 : now - prev;
      prev = now;
      setT((x) => (x + dt) % length);
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [playing, onScreen, pageShown, length]);

  const show = (n: number) => (setPlaying(false), setT(settle(n)));
  /** Jump to the start of beat `n` and play from there. Under reduced motion, show its settled end. */
  const seek = (n: number) => (reduced ? show(n) : (setT(beats[n].at), setPlaying(true)));
  return { ref, t, playing, setPlaying, reduced, show, seek };
}

export function LoopPlayer({ loop }: { loop: Loop }) {
  const { beats, length, Scene } = loop;
  const c = useLoopClock(length, beats);
  const n = beats.findLastIndex((b) => b.at <= c.t);
  const says = beats[n].says;
  const last = n === beats.length - 1;

  return (
    <div ref={c.ref} className="flex flex-col gap-3">
      <p className="sr-only">{loop.summary}</p>
      <div className="flex items-start gap-3">
        {c.reduced ? (
          <>
            <Button onClick={() => c.show(n - 1)} disabled={n === 0} label="Previous step">
              ←
            </Button>
            <Button onClick={() => c.show(last ? 0 : n + 1)} label={last ? "Back to the start" : "Next step"}>
              {last ? "↺" : "→"}
            </Button>
          </>
        ) : (
          <>
            <Button onClick={() => c.setPlaying(!c.playing)} label={c.playing ? "Pause the animation" : "Play the animation"}>
              {c.playing ? "❚❚" : "▶"}
            </Button>
            <Button onClick={() => c.seek(0)} label="Replay from the start">
              ↺
            </Button>
          </>
        )}
        {/* Every caption sits in the same cell, hidden but the one showing, so the line is as tall as
            the longest caption at this width and the scene below never moves. */}
        <p className="grid flex-1 pt-1.5 text-body text-content-primary" aria-live={c.reduced ? "polite" : undefined}>
          {beats.map((b) => (
            <span key={b.at} aria-hidden="true" className="invisible col-start-1 row-start-1">
              {b.says}
            </span>
          ))}
          <span key={says} className="demo-says col-start-1 row-start-1">
            {says}
          </span>
        </p>
      </div>
      <div aria-hidden="true">
        <Scene t={c.t} />
      </div>
      <Steps beats={beats} length={length} t={c.t} current={n} onSeek={c.seek} />
    </div>
  );
}

/**
 * One segment per beat, sized by its length. Each segment jumps to its beat. The bar is drawn thin,
 * but each button is 44px tall, overlapping the space around it so the demo doesn't grow.
 */
function Steps({ beats, length, t, current, onSeek }: { beats: Beat[]; length: number; t: number; current: number; onSeek: (n: number) => void }) {
  const end = ends(beats, length);
  return (
    <div className="relative z-10 -my-5 flex gap-1" role="group" aria-label="Jump to a step">
      {beats.map((b, n) => (
        <Button
          key={n}
          look="bare"
          style={{ flex: end[n] - b.at }}
          label={`Step ${n + 1} of ${beats.length}: ${b.says}`}
          current={n === current}
          onClick={() => onSeek(n)}
        >
          <span className="h-1 bg-border-strong transition-transform duration-fast group-hover:scale-y-150">
            <span className="block h-full bg-accent" style={{ width: `${ramp(t, b.at, end[n]) * 100}%` }} />
          </span>
        </Button>
      ))}
    </div>
  );
}
