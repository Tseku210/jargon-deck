// Coyote time, in slow motion: the same late press, in a game without a grace window and one with it.
import { easeInOut, LoopPlayer, ramp, type Loop } from "../../demo-kit";

/** Real time on the loop's clock, in ms. */
const EDGE = 1800; // feet leave the edge; slow motion starts
const PRESS = 3400; // jump pressed: 80 game-ms after the edge, at 20× slow motion
const LANDED = 5000;
const LENGTH = 9000;

const LATE = 80;
const GRACE = 100;
/** The timer strip under each lane spans this many game-ms. */
const SPAN = 150;

/** Game-ms since the feet left the edge. Stops at the press: that's the moment being judged. */
const sinceEdge = (t: number) => LATE * ramp(t, EDGE, PRESS);

/** Where the runner is: x in % of the lane, y in px (down is positive). */
function position(t: number, jumps: boolean) {
  if (t < EDGE) return { x: 6 + 44 * (t / EDGE), y: 0 };
  const drift = ramp(t, EDGE, PRESS);
  if (t < PRESS) return { x: 50 + 3 * drift, y: 3 * drift * drift };
  const u = ramp(t, PRESS, LANDED);
  if (jumps) return { x: 53 + 32 * easeInOut(u), y: 3 * (1 - u) - 30 * Math.sin(Math.PI * u) };
  return { x: 53 + 5 * u, y: 3 + 90 * u * u };
}

function Lane({ t, grace }: { t: number; grace: number }) {
  const jumps = LATE <= grace;
  const { x, y } = position(t, jumps);
  const keyLit = t >= PRESS && t < PRESS + 500;
  const outcome = ramp(t, LANDED - 600, LANDED - 300);
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center justify-between gap-2">
        <span className="font-mono text-caption text-content-secondary">{grace ? `${grace} ms grace` : "No grace"}</span>
        <span className="flex items-center gap-2">
          <span className={`text-caption ${jumps ? "text-content-primary" : "text-danger"}`} style={{ opacity: outcome }}>
            {jumps ? "Jumps the gap" : "Falls"}
          </span>
          {/* A drawn key in the scene, not a shortcut hint. */}
          <span
            className={`border px-1.5 font-mono text-caption transition-colors duration-fast ${
              keyLit ? "border-accent bg-accent text-surface-page" : "border-border-strong text-content-tertiary"
            }`}
          >
            Jump
          </span>
        </span>
      </div>
      <div className="demo-lane relative h-16 overflow-hidden border border-border-default">
        <div className="absolute bottom-0 left-0 h-4 w-1/2 bg-border-strong" />
        <div className="absolute right-0 bottom-0 h-4 w-1/5 bg-border-strong" />
        <div className="absolute bottom-4 left-0 size-4 bg-accent" style={{ transform: `translate(calc(${x}cqw - 8px), ${y}px)` }} />
      </div>
      <Timer grace={grace} t={t} />
    </div>
  );
}

/** Time since the edge, 0–150 ms. The grace window is the shaded band; the dot is the press. */
function Timer({ grace, t }: { grace: number; t: number }) {
  const at = (ms: number) => `${(ms / SPAN) * 100}%`;
  const inside = LATE <= grace;
  return (
    <div className="flex items-center gap-3">
      <div className="relative h-5 flex-1">
        <div className="absolute inset-x-0 top-2 h-1 bg-border-default" />
        {grace > 0 && <div className="absolute top-1 h-3 bg-accent/30" style={{ left: 0, width: at(grace) }} />}
        <div className="absolute top-1 h-3 w-px bg-content-secondary" style={{ left: at(sinceEdge(t)) }} />
        {t >= PRESS && (
          <div className={`absolute top-0.5 size-4 -translate-x-1/2 rounded-pill ${inside ? "bg-accent" : "bg-danger"}`} style={{ left: at(LATE) }} />
        )}
      </div>
      <span className="w-28 shrink-0 text-right font-mono text-caption text-content-secondary tabular-nums">
        {t < EDGE ? "on the ledge" : `${Math.round(sinceEdge(t))} ms off it`}
      </span>
    </div>
  );
}

function Scene({ t }: { t: number }) {
  return (
    <div className="flex flex-col gap-3">
      <Lane t={t} grace={0} />
      <Lane t={t} grace={GRACE} />
    </div>
  );
}

const loop: Loop = {
  length: LENGTH,
  beats: [
    { at: 0, says: "Two runners head for the same gap." },
    { at: EDGE, says: "Their feet leave the edge. In slow motion, the bar counts the ms since." },
    { at: PRESS, says: `Jump is pressed ${LATE} ms late, in both games.` },
    { at: LANDED - 600, says: `Only the game with a ${GRACE} ms grace window still takes it.` },
  ],
  summary: `Two runners run off a ledge toward a gap. In slow motion, jump is pressed ${LATE} milliseconds after their feet leave the edge. In the game with no grace period the press is ignored and the runner falls. In the game with a ${GRACE} millisecond grace window, the press lands inside the window and the runner jumps across.`,
  Scene,
};

export default function CoyoteTimeDemo() {
  return <LoopPlayer loop={loop} />;
}
