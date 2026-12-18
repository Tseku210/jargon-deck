// Vacuously true: a rule about every cookie holds for an empty jar, because nothing can break it.
import { LoopPlayer, ramp, type Loop } from "../../demo-kit";

type Cookie = "chip" | "plain";

/** Each jar, and when each cookie in it gets checked. The verdict lands after the last check. */
const JARS: { cookies: Cookie[]; checks: number[]; verdict: number }[] = [
  { cookies: ["chip", "plain", "chip"], checks: [700, 1300], verdict: 1700 },
  { cookies: ["chip", "chip"], checks: [3900, 4500], verdict: 4900 },
  { cookies: [], checks: [], verdict: 7900 },
];
const EMPTY_SWEEP = [6700, 7700];
const CODE = 9400;
const LENGTH = 13000;

type Check = "idle" | "checking" | "ok" | "bad";

const CHIPS = [
  [9, 8],
  [18, 12],
  [11, 18],
];

function CookieDot({ kind, state }: { kind: Cookie; state: Check }) {
  const ring = state === "checking" ? "border-content-primary" : state === "bad" ? "border-danger" : "border-border-strong";
  return (
    <div className="flex flex-col items-center gap-1">
      <div className={`relative size-8 rounded-pill border-2 bg-surface-raised ${ring}`}>
        {kind === "chip" &&
          CHIPS.map(([left, top], n) => <span key={n} className="absolute size-1.5 rounded-pill bg-content-primary" style={{ left, top }} />)}
      </div>
      <span className={`h-4 font-mono text-caption ${state === "bad" ? "text-danger" : "text-accent"}`}>
        {state === "ok" ? "✓" : state === "bad" ? "✗" : ""}
      </span>
    </div>
  );
}

function Jar({ t, n }: { t: number; n: number }) {
  const { cookies, checks, verdict } = JARS[n];
  const firstBad = cookies.indexOf("plain");
  const holds = firstBad === -1;
  const sweep = cookies.length === 0 ? ramp(t, EMPTY_SWEEP[0], EMPTY_SWEEP[1]) : 0;
  const state = (i: number): Check => {
    // Checking stops at the first plain cookie: one is enough to break the rule.
    if (firstBad !== -1 && i > firstBad) return "idle";
    const at = checks[i] ?? Infinity;
    if (t < at - 500) return "idle";
    if (t < at) return "checking";
    return cookies[i] === "plain" ? "bad" : "ok";
  };
  return (
    <div className="flex min-w-0 flex-1 flex-col gap-1.5">
      <span className="font-mono text-caption text-content-tertiary">Jar {n + 1}</span>
      <div className="relative flex h-16 items-start justify-center gap-1.5 overflow-hidden border-2 border-t-0 border-border-strong px-1.5 pt-2">
        {cookies.map((c, i) => (
          <CookieDot key={i} kind={c} state={state(i)} />
        ))}
        {cookies.length === 0 && (
          <>
            <span className="self-center text-caption text-content-tertiary" style={{ opacity: ramp(t, EMPTY_SWEEP[1], EMPTY_SWEEP[1] + 200) }}>
              nothing to check
            </span>
            {sweep > 0 && sweep < 1 && <span className="absolute inset-y-0 w-px bg-content-primary" style={{ left: `${sweep * 100}%` }} />}
          </>
        )}
      </div>
      <span className={`font-mono text-body ${t < verdict ? "text-transparent" : holds ? "text-accent" : "text-danger"}`}>
        {holds ? "true" : "false"}
      </span>
    </div>
  );
}

function Scene({ t }: { t: number }) {
  return (
    <div className="flex flex-col gap-3">
      <p className="text-body text-content-secondary">
        Rule: <span className="text-content-primary">every cookie in the jar has chocolate chips.</span>
      </p>
      <div className="flex gap-3">
        {JARS.map((_, n) => (
          <Jar key={n} t={t} n={n} />
        ))}
      </div>
      <code className="min-h-6 font-mono text-caption text-content-secondary" style={{ opacity: ramp(t, CODE, CODE + 300) }}>
        [].every(hasChips) <span className="text-accent">// true</span>
      </code>
    </div>
  );
}

const loop: Loop = {
  length: LENGTH,
  beats: [
    { at: 0, says: "Check each jar. One cookie without chips breaks the rule." },
    { at: 1700, says: "Jar 1 has a plain cookie, so the rule is false." },
    { at: 3200, says: "Jar 2: every cookie has chips, so the rule is true." },
    { at: 6000, says: "Jar 3 is empty. Nothing in it can break the rule, so it is true." },
    { at: CODE, says: "Code agrees: every() on an empty list is true." },
  ],
  summary:
    "A rule says every cookie in the jar has chocolate chips. Jar 1 has a plain cookie, so the rule is false. Jar 2 has only chocolate chip cookies, so it is true. Jar 3 is empty: there is no cookie to break the rule, so it is also true. In code, every() on an empty list returns true for the same reason.",
  Scene,
};

export default function VacuouslyTrueDemo() {
  return <LoopPlayer loop={loop} />;
}
