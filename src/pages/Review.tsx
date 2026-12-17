import { useRef, useState } from "react";
import { matchesTerm } from "../answer.ts";
import { Cue, Demo, Mine, AskAgent, Sources, StubBody, TermBody } from "../components/term.tsx";
import { terms } from "../content/index.ts";
import { isOnControl, isTyping, useKeydown, useNow } from "../hooks.ts";
import { Link, navigate } from "../router.tsx";
import { GRADES, GRADE_LABELS, type Grade } from "../srs/model.ts";
import { nextItems, type QueueItem } from "../srs/queue.ts";
import { newCard, preview } from "../srs/schedule.ts";
import { introduce, progress, review, undo } from "../store.ts";
import { relativeDue, startOfLocalDay } from "../time.ts";

type LearnItem = Extract<QueueItem, { type: "learn" }>;
type CardItem = Extract<QueueItem, { type: "card" }>;

/**
 * One showing of a queue item. The review id is minted here, when the card
 * is shown, so a double tap or a retry of the same grade sends the same id.
 */
type Showing = { item: QueueItem; reviewId: string; cue: number };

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

type Graded = { reviewId: string; item: CardItem; grade: Grade };

export function ReviewPage() {
  const [current, setCurrent] = useState<Showing | null>(next);
  const [graded, setGraded] = useState<Graded[]>([]);
  const [learned, setLearned] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Two taps can land before React re-renders with busy = true.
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

  const grade = (s: Showing & { item: CardItem }, g: Grade, answer: string) =>
    run(async () => {
      await review({ id: s.reviewId, cardId: s.item.id, rating: g, reviewedAt: Date.now(), answer: answer.trim() || null });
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

  return (
    <div className="review">
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      {current === null ? (
        <SessionEnd graded={graded} learned={learned} onUndo={undoLast} />
      ) : current.item.type === "learn" ? (
        <LearnScreen
          key={current.reviewId}
          item={current.item}
          busy={busy}
          onStart={startRemembering}
          onUndo={undoLast}
        />
      ) : (
        <CardScreen
          key={current.reviewId}
          showing={current as Showing & { item: CardItem }}
          busy={busy}
          onGrade={grade}
          onUndo={undoLast}
        />
      )}
    </div>
  );
}

function UndoButton({ onUndo, busy }: { onUndo?: () => void; busy: boolean }) {
  if (!onUndo) return null;
  return (
    <button type="button" className="button ghost" onClick={onUndo} disabled={busy}>
      Undo last grade <kbd>U</kbd>
    </button>
  );
}

const undoKey = (e: KeyboardEvent, onUndo?: () => void) => {
  if (onUndo && !isTyping(e) && !e.metaKey && !e.ctrlKey && (e.key === "u" || e.key === "U")) {
    e.preventDefault();
    onUndo();
    return true;
  }
  return false;
};

function LearnScreen({
  item,
  busy,
  onStart,
  onUndo,
}: {
  item: LearnItem;
  busy: boolean;
  onStart: (item: LearnItem) => void;
  onUndo?: () => void;
}) {
  useKeydown((e) => {
    if (undoKey(e, onUndo)) return;
    if (e.key === "Enter" && !isOnControl(e)) {
      e.preventDefault();
      onStart(item);
    }
  });
  return (
    <article className="card learn">
      <p className="eyebrow">New term · {item.term.deck}</p>
      <h1>{item.term.name}</h1>
      {item.term.aliases && <p className="aliases">Also: {item.term.aliases.join(", ")}</p>}
      <TermBody term={item.term} />
      <div className="actions">
        <button type="button" className="button primary" onClick={() => onStart(item)} disabled={busy}>
          Start remembering <kbd>Enter</kbd>
        </button>
        <UndoButton onUndo={onUndo} busy={busy} />
      </div>
      <p className="hint">Its cards come back as questions later in this session.</p>
    </article>
  );
}

function CardScreen({
  showing,
  busy,
  onGrade,
  onUndo,
}: {
  showing: Showing & { item: CardItem };
  busy: boolean;
  onGrade: (s: Showing & { item: CardItem }, g: Grade, answer: string) => void;
  onUndo?: () => void;
}) {
  const { item } = showing;
  const { term, kind } = item;
  const [answer, setAnswer] = useState("");
  const [revealed, setRevealed] = useState(false);

  const reveal = () => setRevealed(true);

  useKeydown((e) => {
    if (undoKey(e, onUndo)) return;
    if (!revealed) {
      const submitsField =
        (e.target instanceof HTMLInputElement && e.key === "Enter") ||
        (e.target instanceof HTMLTextAreaElement && e.key === "Enter" && (e.metaKey || e.ctrlKey));
      if (submitsField || ((e.key === " " || e.key === "Enter") && !isOnControl(e))) {
        e.preventDefault();
        reveal();
      }
      return;
    }
    if (isTyping(e) || e.metaKey || e.ctrlKey || e.altKey) return;
    const g = Number(e.key);
    if (g >= 1 && g <= 4) {
      e.preventDefault();
      onGrade(showing, g as Grade, answer);
    }
  });

  return (
    <article className="card">
      <p className="eyebrow">
        {kind === "recall" ? "Which term?" : "Explain"} · {term.deck}
        {item.row === null && " · new"}
      </p>

      {kind === "recall" && term.kind === "authored" ? (
        <>
          <Cue text={term.cues[showing.cue]} />
          <label className="field">
            <span>Which term? (optional)</span>
            <input
              value={answer}
              onChange={(e) => setAnswer(e.target.value)}
              readOnly={revealed}
              autoComplete="off"
              autoCapitalize="off"
              spellCheck={false}
              enterKeyHint="done"
            />
          </label>
        </>
      ) : (
        <>
          <h1>{term.name}</h1>
          <label className="field">
            <span>Explain it in your own words, with an example (optional)</span>
            <textarea value={answer} onChange={(e) => setAnswer(e.target.value)} readOnly={revealed} rows={4} />
          </label>
        </>
      )}

      {!revealed ? (
        <div className="actions">
          <button type="button" className="button primary" onClick={reveal}>
            Show answer <kbd>Space</kbd>
          </button>
          <UndoButton onUndo={onUndo} busy={busy} />
        </div>
      ) : (
        <>
          <Back showing={showing} answer={answer} />
          <GradeBar showing={showing} busy={busy} onGrade={(g) => onGrade(showing, g, answer)} />
          <div className="actions">
            <UndoButton onUndo={onUndo} busy={busy} />
          </div>
        </>
      )}
    </article>
  );
}

function Back({ showing, answer }: { showing: Showing & { item: CardItem }; answer: string }) {
  const { term, kind } = showing.item;
  const typed = answer.trim();

  if (term.kind === "stub") {
    return (
      <section className="back" aria-live="polite">
        {typed && <YourAnswer text={typed} />}
        <StubBody term={term} />
      </section>
    );
  }

  if (kind === "recall") {
    const right = matchesTerm(typed, [term.name, ...(term.aliases ?? [])]);
    return (
      <section className="back" aria-live="polite">
        <h1>{term.name}</h1>
        {typed && (
          <p className={right ? "verdict ok" : "verdict miss"}>
            {right ? "✓ Matches" : "✗ Not a match"}: you wrote “{typed}”
          </p>
        )}
        <p className="definition">{term.definition}</p>
        <Demo term={term} />
        <Mine term={term} />
      </section>
    );
  }

  return (
    <section className="back" aria-live="polite">
      <div className={typed ? "compare" : undefined}>
        {typed && <YourAnswer text={typed} />}
        <div>
          {typed && <h3>Definition</h3>}
          <p className="definition">{term.definition}</p>
        </div>
      </div>
      <Demo term={term} />
      <Mine term={term} />
      <AskAgent term={term} />
      <Sources sources={term.sources} />
    </section>
  );
}

function YourAnswer({ text }: { text: string }) {
  return (
    <div className="your-answer">
      <h3>Your answer</h3>
      <p>{text}</p>
    </div>
  );
}

function GradeBar({ showing, busy, onGrade }: { showing: Showing & { item: CardItem }; busy: boolean; onGrade: (g: Grade) => void }) {
  const { settings } = progress();
  const now = useNow();
  const labels = preview(showing.item.row?.fsrs ?? newCard(showing.item.id, now, settings), now, settings);
  return (
    <div className="grades" role="group" aria-label="How well did you remember?">
      {GRADES.map((g) => (
        <button key={g} type="button" className="grade" data-grade={g} onClick={() => onGrade(g)} disabled={busy}>
          <span className="grade-label">{GRADE_LABELS[g]}</span>
          <span className="grade-interval">{labels[g]}</span>
          <kbd>{g}</kbd>
        </button>
      ))}
    </div>
  );
}

function SessionEnd({ graded, learned, onUndo }: { graded: Graded[]; learned: number; onUndo?: () => void }) {
  useKeydown((e) => {
    undoKey(e, onUndo);
  });
  const { cards } = progress();
  const now = useNow();
  const upcoming = cards.filter((c) => !c.suspended && c.due > now).map((c) => c.due);
  const nextDue = upcoming.length > 0 ? Math.min(...upcoming) : null;
  const count = (g: Grade) => graded.filter((r) => r.grade === g).length;

  return (
    <article className="card end">
      <h1>{graded.length + learned === 0 ? "Nothing to study right now" : "Session done"}</h1>
      {graded.length + learned > 0 && (
        <dl className="stats">
          <div>
            <dt>New terms learned</dt>
            <dd>{learned}</dd>
          </div>
          <div>
            <dt>Cards answered</dt>
            <dd>{graded.length}</dd>
          </div>
          {GRADES.map((g) => (
            <div key={g}>
              <dt>{GRADE_LABELS[g]}</dt>
              <dd>{count(g)}</dd>
            </div>
          ))}
        </dl>
      )}
      <p className="hint">{nextDue ? `Next card is due ${relativeDue(nextDue, now)}.` : "No cards scheduled yet."}</p>
      <div className="actions">
        <button type="button" className="button primary" onClick={() => navigate("/")}>
          Back to Today
        </button>
        <Link className="button ghost" href="/terms">
          Library
        </Link>
        {onUndo && (
          <button type="button" className="button ghost" onClick={onUndo}>
            Undo last grade <kbd>U</kbd>
          </button>
        )}
      </div>
    </article>
  );
}
