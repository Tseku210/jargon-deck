import { useHotkey, type Hotkey } from "@tanstack/react-hotkeys";
import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { KeyHint } from "@/components/ui/key-hint";
import { Cue, Definition, Demo, Label, Mine, StubBody } from "../components/term.tsx";
import { terms } from "../content/index.ts";
import type { Term } from "../content/types.ts";
import { useNow } from "../hooks.ts";
import { GRADES, GRADE_LABELS, type Grade } from "../srs/model.ts";
import { nextItems, type QueueItem } from "../srs/queue.ts";
import { newCard, preview } from "../srs/schedule.ts";
import { introduce, progress, review, undo } from "../store.ts";
import { startOfLocalDay } from "../time.ts";
import { LearnScreen, type LearnItem } from "./review/LearnScreen.tsx";
import { Heading, UndoButton } from "./review/parts.tsx";
import { SessionEnd, type Graded } from "./review/SessionEnd.tsx";

type CardItem = Extract<QueueItem, { type: "card" }>;

/**
 * One showing of a queue item. The review id is minted here, when the card
 * is shown, so a double tap or a retry of the same grade sends the same id.
 */
type Showing = { item: QueueItem; reviewId: string; cue: number };
type CardShowing = Showing & { item: CardItem };

const show = (item: QueueItem): Showing => ({
  item,
  reviewId: crypto.randomUUID(),
  cue: item.term.kind === "authored" ? Math.floor(Math.random() * item.term.cues.length) : 0,
});

function next(): Showing | null {
  const { cards, settings } = progress();
  const now = Date.now();
  const [item] = nextItems({ terms, cards, settings, now, startOfDay: startOfLocalDay(now) });
  return item ? show(item) : null;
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
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Two key presses can land before React re-renders with busy = true.
  const inFlight = useRef(false);

  const run = async (action: () => Promise<void>) => {
    if (inFlight.current) return;
    inFlight.current = true;
    setBusy(true);
    setError(null);
    try {
      await action();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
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

  const grade = (s: CardShowing, g: Grade) =>
    run(async () => {
      await review({ id: s.reviewId, cardId: s.item.id, rating: g, reviewedAt: Date.now() });
      setGraded((list) => [...list, { reviewId: s.reviewId, item: s.item, grade: g }]);
      setCurrent(next());
    });

  const last = graded.at(-1);
  const undoLast = last
    ? () =>
        run(async () => {
          await undo(last.reviewId);
          setGraded((list) => list.slice(0, -1));
          const row = progress().cards.find((c) => c.id === last.item.id) ?? null;
          setCurrent(show({ ...last.item, row }));
        })
    : undefined;

  useHotkey("U", () => undoLast?.(), { enabled: !!undoLast && !busy, meta: { name: "Undo last grade", group: "Review" } });

  return (
    <div className="flex flex-col gap-4">
      {error && (
        <p className="text-danger" role="alert">
          {error}
        </p>
      )}
      {current === null ? (
        <SessionEnd graded={graded} learned={learned} onUndo={undoLast} />
      ) : current.item.type === "learn" ? (
        <LearnScreen key={current.reviewId} item={current.item} busy={busy} onStart={startRemembering} onUndo={undoLast} />
      ) : (
        <CardScreen key={current.reviewId} showing={current as CardShowing} busy={busy} onGrade={grade} onUndo={undoLast} />
      )}
    </div>
  );
}

function CardScreen({ showing, busy, onGrade, onUndo }: { showing: CardShowing; busy: boolean; onGrade: (s: CardShowing, g: Grade) => void; onUndo?: () => void }) {
  const { term, kind } = showing.item;
  const [revealed, setRevealed] = useState(false);
  const reveal = () => setRevealed(true);

  useHotkey("Space", reveal, { enabled: !revealed, meta: { name: "Show answer", group: "Review" } });
  useHotkey("Enter", reveal, { enabled: !revealed });

  const asksForTerm = kind === "recall" && term.kind === "authored";
  return (
    <>
    <Card>
      <CardContent>
        <div className="flex flex-col gap-8">
          <div className="flex flex-col gap-6">
            <Label>
              {asksForTerm ? "Which term?" : "What does it mean?"} · {term.deck}
              {showing.item.row === null && " · new"}
            </Label>
            {asksForTerm ? (
              <>
                <Definition text={maskTerm(term.definition, term)} />
                <Cue text={maskTerm(term.cues[showing.cue], term)} />
                <Demo term={term} />
              </>
            ) : (
              <Heading term={term} />
            )}
          </div>

          {!revealed ? (
            <div className="flex flex-wrap items-center gap-3">
              <Button size="lg" onClick={reveal} aria-keyshortcuts="Space">
                <KeyHint keys="Space">Show answer</KeyHint>
              </Button>
              <UndoButton onUndo={onUndo} busy={busy} />
            </div>
          ) : (
            <section className="flex flex-col gap-8 border-t border-border-default pt-8" aria-live="polite">
              <Back showing={showing} />
            </section>
          )}
        </div>
      </CardContent>
    </Card>
    {revealed && <GradeBar showing={showing} busy={busy} onGrade={(g) => onGrade(showing, g)} onUndo={onUndo} />}
    </>
  );
}

function Back({ showing }: { showing: CardShowing }) {
  const { term, kind } = showing.item;
  if (term.kind === "stub") return <StubBody term={term} />;
  if (kind === "recall") {
    return (
      <>
        <Heading term={term} />
        <Mine term={term} />
      </>
    );
  }
  return (
    <>
      <Definition text={term.definition} />
      <Demo term={term} />
      <Mine term={term} />
    </>
  );
}

function GradeKey({ grade, enabled, onGrade }: { grade: Grade; enabled: boolean; onGrade: (g: Grade) => void }) {
  useHotkey(String(grade) as "1", () => onGrade(grade), { enabled, requireReset: true, meta: { name: GRADE_LABELS[grade], group: "Review" } });
  return null;
}

function GradeBar({ showing, busy, onGrade, onUndo }: { showing: CardShowing; busy: boolean; onGrade: (g: Grade) => void; onUndo?: () => void }) {
  const { settings } = progress();
  const now = useNow();
  const intervals = preview(showing.item.row?.fsrs ?? newCard(showing.item.id, now, settings), now, settings);
  return (
    <div className="sticky bottom-0 flex flex-col gap-3 border-t border-border-default bg-surface-page py-4">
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
      {onUndo && (
        <div>
          <UndoButton onUndo={onUndo} busy={busy} />
        </div>
      )}
    </div>
  );
}
