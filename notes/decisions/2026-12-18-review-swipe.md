# Review card: swipe to grade on touch

Decided on 2026-12-18 from a prototype round at `/proto/swipe`. The prototype is deleted.

## Decision

- "Split". With a mouse or trackpad, the card keeps the Flip button and the four grade
  buttons. On touch, the buttons give way to a swipe. The choice follows the main pointer
  (`pointer: coarse`), not the screen width, so an iPad swipes and a laptop clicks.
- A tap on the card flips it, everywhere. Taps that start on a button or link inside the card
  (the demo's controls, "Show demo") don't flip.
- On touch, a sideways drag grades from either face, before or after the flip. Distance picks
  the grade, from the centre outward: 72px left is Hard, 160px left is Again; 72px right is
  Good, 160px right is Easy.
- A flick faster than 0.5px/ms short of 72px commits that side's near grade (Hard or Good). A
  slower, shorter drag springs back in 300ms on `--ease-flip`.
- The card follows the finger 1:1 and tilts up to 12°. After 8px the axis locks: a vertical
  move is the browser's, so a long answer still scrolls.
- A stamp on the card's trailing edge names the grade a release would commit and its next
  interval. Short of a threshold it previews that side's near grade, faint. Below the card a
  guide lists the grades in drag order; the zone the drag is in gets an edge in the grade's
  colour, and its text stays neutral.
- Grade colours: Again `danger`, Hard `grade-hard` (amber), Good `accent`, Easy `grade-easy`
  (green). The two new roles are in DESIGN.md.
- A swiped card is thrown from where it was let go, in the direction it was dragged. Button
  grades throw as before: Again left, the rest right.
- On touch the Flip and grade buttons stay in the page for screen readers and keyboards, out
  of sight. Undo stays visible.

## Rejected

- "Buttons" everywhere: no swipe, so a phone review needs two taps per card at the bottom of
  the screen.
- "Frequency" (near thresholds Again and Good, far ones Hard and Easy): the two common grades
  are the short drags, but Again nearer than Hard has to be learned.
- "Binary" (Again and Good by swipe, Hard and Easy as buttons): matches Quizlet's two-way
  swipe, but splits grading between a gesture and buttons.
- Up and down swipes for Hard and Easy: the card back scrolls vertically on a phone.
- Swiping only after the flip: the user wants to grade a card they know from the front.
- Arrows in the guide, and the guide's text in the grade colours: the user wanted plain text,
  with the colour only on the live edge.
