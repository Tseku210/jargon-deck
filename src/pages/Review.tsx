import { useHotkey, type Hotkey } from "@tanstack/react-hotkeys";
import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { KeyHint } from "@/components/ui/key-hint";
import { Cue, Definition, Demo, Label, Meaning, StubBody } from "../components/term.tsx";
import { terms } from "../content/index.ts";
import type { AuthoredTerm, Term } from "../content/types.ts";
import { useNow } from "../hooks.ts";
import { GRADES, GRADE_LABELS, type Grade } from "../srs/model.ts";
import { nextItems, type QueueItem } from "../srs/queue.ts";
import { newCard, preview } from "../srs/schedule.ts";
import { introduce, progress, review, undo } from "../store.ts";
import { startOfLocalDay } from "../time.ts";
import { Deck, Thrown, type ThrownCard } from "./review/Deck.tsx";
import { SWIPE_ORDER, useCoarsePointer, type Release } from "./review/swipe.ts";
import { LearnScreen, type LearnItem } from "./review/LearnScreen.tsx";
import { Heading, UndoButton } from "./review/parts.tsx";
import { SessionEnd, type Graded } from "./review/SessionEnd.tsx";

type CardItem = Extract<QueueItem, { type: "card" }>;

/**
 * One showing of a queue item. The review id is minted here, when the card
 * is shown, so a double tap or a retry of the same grade sends the same id.
 * `behind` is how many items were queued after it, for the deck. `deal` is true when the deck
 * appears fresh, not when this card replaces a graded one on the same deck.
 */
type Showing = { item: QueueItem; reviewId: string; cue: number; behind: number; deal: boolean };
type CardShowing = Showing & { item: CardItem };

const show = (item: QueueItem, behind: number, deal = true): Showing => ({
  item,
  reviewId: crypto.randomUUID(),
  cue: item.term.kind === "authored" ? Math.floor(Math.random() * item.term.cues.length) : 0,
  behind,
  deal,
});

function next(): Showing | null {
  const { cards, settings } = progress();
  const now = Date.now();
  const items = nextItems({ terms, cards, settings, now, startOfDay: startOfLocalDay(now) });
  return items.length > 0 ? show(items[0], items.length - 1) : null;
}

/** Hide the term's own name in text shown before the answer. */
function maskTerm(text: string, term: Term): string {
  const names = [term.name, ...(term.kind === "authored" ? (term.aliases ?? []) : [])];
  const escaped = names.map((n) => n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  return text.replace(new RegExp(`\\b(?:${escaped.join("|")})\\b`, "gi"), "____");
}

export function ReviewPage() {
  const [current, setCurrent] = useState<Showing | null>(next);
  const [graded, setGraded] = useState<Graded[]>([]);
  const [learned, setLearned] = useState(0);
  const [thrown, setThrown] = useState<ThrownCard[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Two key presses can land before React re-renders with busy = true.
  const inFlight = useRef(false);

  /** Resolves true when the action ran and succeeded. */
  const run = async (action: () => Promise<void>): Promise<boolean> => {
    if (inFlight.current) return false;
    inFlight.current = true;
    setBusy(true);
    setError(null);
    try {
      await action();
      return true;
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
      return false;
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  };

  const startRemembering = (item: LearnItem) =>
    run(async () => {
      await introduce(item.cardIds, Date.now());
      setLearned((n) => n + 1);
      setCurrent(next());
    });

  const grade = (s: CardShowing, g: Grade, how: Grading) =>
    run(async () => {
      await review({ id: s.reviewId, cardId: s.item.id, rating: g, reviewedAt: Date.now() });
      setGraded((list) => [...list, { reviewId: s.reviewId, item: s.item, grade: g }]);
      const upcoming = next();
      // Throw the card off only when the next one lands on the same deck.
      if (upcoming?.item.type === "card") {
        // A swiped card leaves the way it was dragged; a button sends Again left and the rest right.
        const dir = how.release ? (how.release.x < 0 ? "left" : "right") : g === 1 ? "left" : "right";
        const face = how.side === "front" ? <Front showing={s} active={false} /> : <Back showing={s} seen />;
        setThrown((list) => [...list, { id: s.reviewId, dir, side: how.side, face, from: how.release }]);
        setCurrent({ ...upcoming, deal: false });
      } else {
        setCurrent(upcoming);
      }
    });

  const last = graded.at(-1);
  const undoLast = last
    ? () =>
        run(async () => {
          await undo(last.reviewId);
          setGraded((list) => list.slice(0, -1));
          const row = progress().cards.find((c) => c.id === last.item.id) ?? null;
          setCurrent(show({ ...last.item, row }, current ? current.behind + 1 : 0, current?.item.type !== "card"));
        })
    : undefined;

  useHotkey("U", () => undoLast?.(), { enabled: !!undoLast && !busy, meta: { name: "Undo last grade", group: "Review" } });

  return (
    <div className="relative flex flex-col gap-4">
      {current === null ? (
        <SessionEnd graded={graded} learned={learned} onUndo={undoLast} />
      ) : current.item.type === "learn" ? (
        <LearnScreen key={current.reviewId} item={current.item} busy={busy} onStart={startRemembering} onUndo={undoLast} />
      ) : (
        <>
          <CardScreen key={current.reviewId} showing={current as CardShowing} busy={busy} onGrade={grade} onUndo={undoLast} />
          <Thrown cards={thrown} onDone={(id) => setThrown((list) => list.filter((c) => c.id !== id))} />
        </>
      )}
      {error && (
        <p className="text-danger" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

/** How a grade was given: the face showing, and where the card was let go if it was swiped. */
type Grading = { side: "front" | "back"; release?: Release };

/**
 * One card. With a mouse: tap or Space flips, buttons grade. On touch: tap flips and a sideways
 * swipe grades from either face, so the buttons give way to a guide of where each grade sits.
 * Decided in notes/decisions/2026-12-18-review-swipe.md.
 */
function CardScreen({
  showing,
  busy,
  onGrade,
  onUndo,
}: {
  showing: CardShowing;
  busy: boolean;
  onGrade: (s: CardShowing, g: Grade, how: Grading) => Promise<boolean>;
  onUndo?: () => void;
}) {
  const [revealed, setRevealed] = useState(false);
  // Grades appear once the answer has been seen, and stay when the card is flipped back.
  const [seen, setSeen] = useState(false);
  const [zone, setZone] = useState<Grade | null>(null);
  const touch = useCoarsePointer();
  const { settings } = progress();
  const now = useNow();
  const intervals = preview(showing.item.row?.fsrs ?? newCard(showing.item.id, now, settings), now, settings);
  const flip = () => {
    setRevealed((r) => !r);
    setSeen(true);
  };
  const side = revealed ? "back" : "front";
  const gradeWith = (g: Grade, release?: Release) => onGrade(showing, g, { side, release });

  useHotkey("Space", flip, { meta: { name: "Flip the card", group: "Review" } });
  useHotkey("Enter", flip);

  const flipButton = (
    <Button
      size="lg"
      variant="outline"
      // On touch, and once the grades show, the card itself is the flip: the button stays for keyboards and screen readers.
      className={touch || seen ? "sr-only" : "w-full"}
      onClick={flip}
      aria-keyshortcuts="Space"
      aria-label={revealed ? "Flip to the question" : "Flip to the answer"}
    >
      <KeyHint keys="Space">Flip</KeyHint>
    </Button>
  );

  return (
    <>
      <Deck
        behind={showing.behind}
        deal={showing.deal}
        revealed={revealed}
        front={<Front showing={showing} active={!revealed} />}
        back={<Back showing={showing} seen={seen} />}
        gestures={{ swipe: touch, busy, onTap: flip, onCommit: gradeWith, onZone: setZone, intervals }}
      />
      {touch ? (
        <>
          {flipButton}
          <SwipeGuide intervals={intervals} zone={zone} seen={seen} busy={busy} onGrade={gradeWith} />
          <div>
            <UndoButton onUndo={onUndo} busy={busy} />
          </div>
        </>
      ) : (
        <ActionBar busy={busy} onUndo={onUndo}>
          {flipButton}
          {seen && <GradeButtons intervals={intervals} busy={busy} onGrade={gradeWith} />}
        </ActionBar>
      )}
    </>
  );
}

/**
 * On touch, in place of the grade buttons: where each grade sits along the swipe, its next
 * interval, and an edge in the grade's colour on the zone the drag is in. The buttons stay for
 * screen readers and keyboards, out of sight.
 */
function SwipeGuide({ intervals, zone, seen, busy, onGrade }: { intervals: Record<Grade, string>; zone: Grade | null; seen: boolean; busy: boolean; onGrade: (g: Grade) => void }) {
  return (
    <div className="flex flex-col gap-2">
      {!seen && <p className="text-center font-mono text-caption text-content-tertiary">Tap to flip · swipe to grade</p>}
      <div className="flex min-h-11 items-center justify-between gap-2 font-mono text-caption text-content-tertiary" aria-hidden="true">
        {SWIPE_ORDER.map((g) => (
          <span key={g} className="deck-guide-zone" data-grade={g} data-live={zone === g || undefined}>
            {GRADE_LABELS[g]} <span className="opacity-70">{intervals[g]}</span>
          </span>
        ))}
      </div>
      <div className="sr-only" role="group" aria-label="How well did you remember?">
        {GRADES.map((g) => (
          <Button key={g} variant="outline" onClick={() => onGrade(g)} disabled={busy} aria-keyshortcuts={String(g)}>
            {GRADE_LABELS[g]}, next in {intervals[g]}
            <GradeKey grade={g} enabled={!busy} onGrade={onGrade} />
          </Button>
        ))}
      </div>
    </div>
  );
}

/**
 * The question side, centered. No question label: a term asks what it means, a definition asks
 * which term. The deck and the New mark sit in the corners.
 */
function Front({ showing, active }: { showing: CardShowing; active: boolean }) {
  const { term, kind } = showing.item;
  return (
    <>
      <div className="absolute inset-x-6 top-5 flex items-baseline justify-between gap-4">
        <span className="font-mono text-caption text-content-tertiary">{term.deck}</span>
        {showing.item.row === null && (
          <span className="inline-flex items-center gap-1.5 font-mono text-caption text-accent">
            <span aria-hidden="true" className="size-1.5 bg-accent" />
            New
          </span>
        )}
      </div>
      {kind === "recall" && term.kind === "authored" ? (
        <Centered>
          <h2 className="sr-only">Which term?</h2>
          <DemoToggle term={term} active={active}>
            <Definition text={maskTerm(term.definition, term)} />
            <Cue text={maskTerm(term.cues[showing.cue], term)} />
          </DemoToggle>
        </Centered>
      ) : (
        <Centered>
          <h2 className="sr-only">What does it mean?</h2>
          <Heading term={term} />
        </Centered>
      )}
    </>
  );
}

/**
 * The answer side, left-aligned and centered vertically when it fits. The question side is turned
 * away, so explain cards repeat the term.
 */
function Back({ showing, seen }: { showing: CardShowing; seen: boolean }) {
  const { term, kind } = showing.item;
  if (kind === "recall" && term.kind === "authored") return <Heading term={term} />;
  return (
    <div className="flex flex-col gap-6">
      <Label>{term.name}</Label>
      {term.kind === "stub" ? (
        <StubBody term={term} />
      ) : (
        <>
          <Meaning term={term} />
          {/* Mounted at the flip, so a loop starts at its first beat when you see it. */}
          {seen && <Demo term={term} />}
        </>
      )}
    </div>
  );
}

/** The question side's text: centered, held to a short measure. */
function Centered({ children }: { children: ReactNode }) {
  return <div className="flex w-full max-w-xl flex-col items-center gap-6 self-center text-center text-balance">{children}</div>;
}

/**
 * On a recall card the demo folds away, so the definition and the symptom stay the prompt. Opening
 * it pushes the prompt up; the prompt glides there on the deck's curve instead of jumping, and the
 * demo rises in under it as one gesture. Closing glides it back down.
 */
function DemoToggle({ term, active, children }: { term: AuthoredTerm; active: boolean; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const head = useRef<HTMLDivElement>(null);
  // Where the prompt sat before the change. The rect includes a glide still running, so a quick
  // second press starts from where the eye is.
  const from = useRef<number | null>(null);
  const glide = useRef<Animation | null>(null);
  const toggle = () => {
    from.current = head.current?.getBoundingClientRect().top ?? null;
    setOpen((o) => !o);
  };
  useHotkey("D", toggle, { enabled: active && !!term.Demo, meta: { name: "Show the demo", group: "Review" } });

  useLayoutEffect(() => {
    const el = head.current;
    const top = from.current;
    from.current = null;
    if (!el || top === null) return;
    glide.current?.cancel();
    const dy = top - el.getBoundingClientRect().top;
    if (!dy || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    glide.current = el.animate([{ translate: `0 ${dy}px` }, { translate: "0 0" }], {
      duration: 270,
      easing: getComputedStyle(el).getPropertyValue("--ease-flip"),
    });
  }, [open]);

  return (
    <>
      <div ref={head} className="flex flex-col items-center gap-6">
        {children}
        {term.Demo && (
          <Button variant="ghost" onClick={toggle} aria-expanded={open} aria-keyshortcuts="D">
            <KeyHint keys="D">{open ? "Hide demo" : "Show demo"}</KeyHint>
          </Button>
        )}
      </div>
      {open && (
        <div className="deck-demo-in w-full text-start">
          <Demo term={term} />
        </div>
      )}
    </>
  );
}

function GradeKey({ grade, enabled, onGrade }: { grade: Grade; enabled: boolean; onGrade: (g: Grade) => void }) {
  useHotkey(String(grade) as "1", () => onGrade(grade), { enabled, requireReset: true, meta: { name: GRADE_LABELS[grade], group: "Review" } });
  return null;
}

/** The one place a card's actions sit, under it: Flip until the answer is seen, then the grades. */
function ActionBar({ busy, onUndo, children }: { busy: boolean; onUndo?: () => void; children: ReactNode }) {
  return (
    <div className="sticky bottom-0 flex flex-col gap-3 border-t border-border-default bg-surface-page py-4">
      {children}
      {onUndo && (
        <div>
          <UndoButton onUndo={onUndo} busy={busy} />
        </div>
      )}
    </div>
  );
}

function GradeButtons({ intervals, busy, onGrade }: { intervals: Record<Grade, string>; busy: boolean; onGrade: (g: Grade) => void }) {
  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4" role="group" aria-label="How well did you remember?">
      {GRADES.map((g) => (
        <Button
          key={g}
          size="lg"
          variant={g === 1 ? "destructive" : g === 3 ? "default" : "outline"}
          onClick={() => onGrade(g)}
          disabled={busy}
          aria-keyshortcuts={String(g)}
        >
          <KeyHint keys={String(g) as Hotkey}>{GRADE_LABELS[g]}</KeyHint>
          <span className="font-mono text-caption opacity-70">{intervals[g]}</span>
          <GradeKey grade={g} enabled={!busy} onGrade={onGrade} />
        </Button>
      ))}
    </div>
  );
}
