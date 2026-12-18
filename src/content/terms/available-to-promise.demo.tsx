// Available-to-promise, told as a bakery shelf: what's on it never changes, what you can promise does.
import { easeOut, LoopPlayer, ramp, Tick, type Loop } from "../../demo-kit";

const ANA = 1800;
const BEN = 4400;
const WALK_IN = 7000;
const LENGTH = 12500;

/** Who each cake is set aside for, and when. */
const SET_ASIDE = [
  { who: "Ana", at: ANA },
  { who: "Ana", at: ANA + 150 },
  { who: "Ben", at: BEN },
  null,
  null,
];

function Cake({ t, n }: { t: number; n: number }) {
  const hold = SET_ASIDE[n];
  const held = hold ? easeOut(ramp(t, hold.at, hold.at + 400)) : 0;
  // The two free cakes light up as the walk-in's order is counted.
  const counted = !hold && t >= WALK_IN + 700 + (n - 3) * 350;
  return (
    <div className="flex flex-col items-center gap-1">
      <div
        className={`relative grid size-11 place-items-center border-2 transition-colors duration-fast ${
          counted ? "border-accent bg-accent/25" : held ? "border-dashed border-border-strong bg-transparent" : "border-accent/60 bg-accent/10"
        }`}
      >
        <span className="absolute inset-x-1 top-1 h-1.5 bg-current opacity-40" />
      </div>
      <span className="h-4 font-mono text-caption text-content-secondary" style={{ opacity: held, translate: `0 ${(1 - held) * -4}px` }}>
        {hold?.who}
      </span>
    </div>
  );
}

function Count({ label, value, accent }: { label: string; value: number; accent?: boolean }) {
  return (
    <div className="flex flex-col">
      <span className="text-caption text-content-secondary">{label}</span>
      <Tick value={value} className={`font-mono text-title tabular-nums ${accent ? "text-accent" : "text-content-primary"}`} />
    </div>
  );
}

function Scene({ t }: { t: number }) {
  const free = 5 - SET_ASIDE.filter((h) => h && t >= h.at).length;
  const asked = ramp(t, WALK_IN, WALK_IN + 300);
  const short = t >= WALK_IN + 1800;
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-1">
          <span className="font-mono text-caption text-content-tertiary">Shelf</span>
          <div className="flex gap-2">
            {SET_ASIDE.map((_, n) => (
              <Cake key={n} t={t} n={n} />
            ))}
          </div>
        </div>
        <div className="flex gap-5">
          <Count label="On the shelf" value={5} />
          <Count label="Free to promise" value={free} accent />
        </div>
      </div>
      <div className="flex min-h-7 items-center gap-2 text-body" style={{ opacity: asked }}>
        <span className="text-content-secondary">Walk-in wants 3:</span>
        <span className="font-mono text-accent">✓ ✓</span>
        <span className={`font-mono ${short ? "text-danger" : "text-transparent"}`}>✗ only 2 are free</span>
      </div>
    </div>
  );
}

const loop: Loop = {
  length: LENGTH,
  beats: [
    { at: 0, says: "A bakery has 5 cakes on the shelf." },
    { at: ANA, says: "Ana orders 2 by phone. They stay on the shelf, set aside for her." },
    { at: BEN, says: "Ben orders 1. Still 5 on the shelf, but only 2 are free." },
    { at: WALK_IN, says: "Someone walks in and wants 3. You can promise only 2." },
  ],
  summary:
    "A bakery has 5 cakes. Ana orders 2 by phone and Ben orders 1; those cakes stay on the shelf but are set aside. The shelf still shows 5, but only 2 are free to promise. A walk-in customer wants 3 and can be promised only 2.",
  Scene,
};

export default function AvailableToPromiseDemo() {
  return <LoopPlayer loop={loop} />;
}
