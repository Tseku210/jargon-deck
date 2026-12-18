# Term demos: loops, plain definitions, an example

Decided on 2026-12-18 from the prototype at `/proto/demo` (Before: the old interactive demo and
definition; After: the loop). The prototype is deleted.

## Decision

- A demo is a short loop that plays by itself, or an interactive mock when moving a control is the
  point. The loop tells one everyday story (a bakery shelf for available-to-promise) in captioned
  beats, then holds the last beat and starts over.
- The loop player (`src/demo-kit/loop.tsx`): pause and replay buttons, a caption two lines tall,
  and a step bar with one segment per beat, sized by its length, each a 44px target that jumps to
  its beat. It stops while off-screen or in a background tab. Under reduced motion it never runs:
  it shows each beat's settled end, with ← and → buttons.
- Numbers that change tick up into place (240ms, `--ease-out-expo`); the caption fades in.
- Definitions use everyday words ("set aside for other orders", not "committed stock").
- An `example` sits under the definition on the answer side and the term page. It stays off the
  question side, where it would give the answer away.
- On a recall card the demo still folds behind [D]. Opening it glides the prompt up 270ms on
  `--ease-flip` while the demo rises in with it; closing is instant.
- The answer side mounts its demo at the flip, so a loop starts at its first beat.

## Rejected

- "Before": the interactive on-hand / available switch for available-to-promise. It shows nothing
  until you move the control; the loop tells the story on its own.
- The trade-terms definition ("stock on hand minus stock committed to other orders"): correct, but
  it leans on words ("on hand", "committed") that need explaining themselves.
