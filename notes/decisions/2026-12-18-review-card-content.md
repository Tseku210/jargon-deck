# Review card: what goes on each side

Decided on 2026-12-18 from two prototype rounds at `/proto/card`. The prototype is deleted.

## Decision

- Both sides center their content vertically when it fits, and scroll from the top when it
  doesn't (`justify-content: safe center`). The question side also centers its text
  horizontally, held to about 36rem. The answer side stays left-aligned at full width.
- Question side ("Corners"): no question label. The prompt says what is asked: a term asks what
  it means, a definition and a symptom ask which term. The deck name sits small in the top-left
  corner, and a new card shows a blue square and "New" in the top-right corner.
- On a recall card the demo folds behind [D], so the definition and the symptom stay the prompt.
- Answer side: the term, then the definition and the demo, as before. "In your project" (the
  term's `mine` note) is not on the card: it did not help answer or grade.

## Rejected

- The centered stack with an uppercase label line ("WHAT DOES IT MEAN? · DECK · NEW") above the
  prompt: the label competed with the prompt and the card read as empty around it.
- Index (pinned header and footer): framed the empty space instead of removing it.
- Split (two columns): long terms wrapped in half a card, and cards with no demo needed filler.
- Manpage (answer blacked out in place): the most text on the card; section labels added noise.
- Caption (labels on a line under the deck): too far from the card to notice.
- Inline (question as a line under the prompt, blue top edge for new): lost the deck name, and the
  edge was too subtle.
- Tab (a divider tab above the deck): it does not turn with the card, and shows no question.
