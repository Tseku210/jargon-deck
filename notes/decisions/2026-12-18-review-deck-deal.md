# Review deck: how it appears

Decided on 2026-12-18 from a prototype round at `/proto/deal`. The prototype is deleted.

## Decision

- "Fade + drop". When the deck appears fresh (the first card of a session, after the screen for
  learning a new term, an undo from the session end), the top card fades in where it sits while
  growing from 97% to full size, from its center. The cards behind it drop 48px from above and
  fade in, after the top card has started.
- Each piece runs 270ms (`--duration-flip` × 0.6) on `--ease-out-quad`,
  cubic-bezier(0.25, 0.46, 0.45, 0.94).
- The cards behind start 90ms, 158ms and 203ms after the top card: the gaps shrink, so the pile
  reads as one motion. The whole entrance ends about 470ms in.
- Not after a grade: the throw and the next card rising already carry that moment, so the pile
  stays where it is.
- Reduced motion: the global rule drops the durations to 0, so the deck just appears.

## Rejected

- Fan (the top card rises, the pile slides out from under it, 40ms gaps): the pile only shows its
  last 36px, so the fan was easy to miss.
- Stack up (built bottom first, the top card lands last): the card you read arrived last.
- One piece (card and pile rise together, no stagger): never shows that it is a pile.
- Dealt (slides in from the right, tilted): sideways motion suggests "next card", not a session
  starting.
- Dealt from top (everything drops in from above): the starting point for the winner, which keeps
  the drop for the pile but leaves the top card in place. A tilt on the drop was tried and dropped.
- ease-out-expo and the flip curve for the deal: expo covers most of the drop in the first 70ms;
  the gentler quad was picked.
- No scale on the top card: a 0.97 → 1 scale was added on request and kept.
