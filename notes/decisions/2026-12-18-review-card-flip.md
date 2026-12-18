# Review card: the flip

Decided on 2026-12-18 from two prototype rounds at `/proto/review`. The prototype is deleted.

## Decision

- The review card is the top card of a visible deck. Up to three cards peek out below it, each
  12px lower and 4% narrower than the one above. The pile shrinks as the session runs out.
- Space or Enter flips the card side to side (`rotateY`), and flips it back. The question side
  and the answer side never show at once. The answer side repeats the term for explain cards.
- The flip runs 450ms on `cubic-bezier(0.32, 0.72, 0, 1)`. The answer side shows after 72ms and
  the card is 90% turned at 165ms, so the length goes into the settle, not into waiting.
- Grades show once the answer has been seen, and stay while the card is flipped back.
- Grading throws the card off the deck: left for Again, right for the others, 315ms on
  `cubic-bezier(0.19, 1, 0.22, 1)`. The next card rises out of the pile in 270ms.
- Reduced motion: the global rule in `src/index.css` drops every duration to 0, so the card swaps
  sides at once and nothing flies.

## Rejected

- **Instant reveal below the card** (the old screen): no sense of a card at all, which was the ask.
- **Flip as a single card with no stack**: the card grew to the taller side, so short fronts sat
  in a big empty card, and nothing showed how much was left.
- **Fold** (the answer hinges down under the question): you can compare question and answer, but
  it is not a flip, and tall answers pushed the grade buttons far down.
- **Turn** (end over end, `rotateX`): looked short and squashed on a card wider than it is tall.
- **Lift** (spin while the card rises off the pile): the most motion, on an action done hundreds
  of times a day.
- **Notepad** (the question peels up from a top hinge): reads as a page turn, and flipping back
  drops the page onto the answer.
- **300ms**: on this curve it only cuts the settle (the answer shows at 48ms instead of 72ms), and
  the card snaps instead of turning. Try 380ms first if 450ms ever feels slow.
