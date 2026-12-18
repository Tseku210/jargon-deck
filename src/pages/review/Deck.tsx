import { useRef, type ReactNode } from "react";
import { GRADE_LABELS, type Grade } from "../../srs/model.ts";
import "./deck.css";
import { useSwipe, type Release } from "./swipe.ts";

/** What the card does under a finger or a click. Without it the card only shows. */
export type CardGestures = {
  /** Sideways drags grade only when true: on touch. A tap flips the card either way. */
  swipe: boolean;
  /** While a grade saves, the card holds still: no new drag starts. */
  busy: boolean;
  onTap: () => void;
  /** Resolves false when the grade was not saved, and the card springs back. */
  onCommit: (grade: Grade, release: Release) => Promise<boolean>;
  onZone: (grade: Grade | null) => void;
  /** The next interval per grade, for the stamp. */
  intervals: Record<Grade, string>;
};

/**
 * The review card as the top card of a deck. `behind` is how many cards are still to come;
 * up to three of them peek out below. Mount it with a new `key` per card so the card rises
 * out of the pile. `deal` fans the pile out from under the card, for a deck that appears fresh.
 */
export function Deck({
  behind,
  deal = false,
  revealed,
  front,
  back,
  gestures,
}: {
  behind: number;
  deal?: boolean;
  revealed: boolean;
  front: ReactNode;
  back: ReactNode;
  gestures?: CardGestures;
}) {
  const depth = Math.min(behind, 3);
  const stamp = useRef<HTMLDivElement>(null);
  const swipe = useSwipe({
    swipe: !!gestures?.swipe && !gestures.busy,
    onTap: () => gestures?.onTap(),
    onCommit: async (g, release) => {
      if (!(await gestures!.onCommit(g, release))) swipe.cancelCommit();
    },
    onZone: (g) => gestures?.onZone(g),
    paintStamp: (g, side, strength) => {
      const s = stamp.current;
      if (!s) return;
      s.dataset.side = side;
      if (g && gestures) {
        s.textContent = `${GRADE_LABELS[g]} · ${gestures.intervals[g]}`;
        s.dataset.grade = String(g);
      }
      s.style.opacity = g ? String(strength) : "0";
    },
  });
  return (
    <div className="deck" data-deal={deal || undefined}>
      {[3, 2, 1]
        .filter((d) => d <= depth)
        .map((d) => (
          <div key={d} className="deck-edge" data-depth={d} aria-hidden="true" />
        ))}
      <div ref={swipe.ref} className="deck-drag" data-gestures={gestures ? "" : undefined} data-swipe={gestures?.swipe || undefined} {...(gestures ? swipe.handlers : {})}>
        <div className="deck-card" data-rise="">
          <div className="deck-turn" data-revealed={revealed || undefined}>
            <section className="deck-face" data-side="front" inert={revealed} aria-hidden={revealed} aria-label="Question">
              {front}
            </section>
            <section className="deck-face" data-side="back" inert={!revealed} aria-hidden={!revealed} aria-label="Answer">
              {back}
            </section>
          </div>
        </div>
        {gestures?.swipe && <div ref={stamp} className="deck-stamp" aria-hidden="true" />}
      </div>
    </div>
  );
}

/** `side` is the face that was showing. `from` is where a swipe let go, so the throw carries on from there. */
export type ThrownCard = { id: string; dir: "left" | "right"; side: "front" | "back"; face: ReactNode; from?: Release };

/** Graded cards flying off the deck. Sits over the deck, at the top of its container. */
export function Thrown({ cards, onDone }: { cards: ThrownCard[]; onDone: (id: string) => void }) {
  if (cards.length === 0) return null;
  return (
    <div className="deck-thrown" aria-hidden="true" inert>
      {cards.map((c) => (
        <div
          key={c.id}
          className="deck-card"
          data-dir={c.dir}
          data-from={c.from ? "" : undefined}
          style={c.from && { translate: `${c.from.x}px 0`, rotate: `${c.from.rotate}deg` }}
          onAnimationEnd={(e) => e.target === e.currentTarget && onDone(c.id)}
        >
          <div className="deck-face" data-thrown-side={c.side}>
            {c.face}
          </div>
        </div>
      ))}
    </div>
  );
}
