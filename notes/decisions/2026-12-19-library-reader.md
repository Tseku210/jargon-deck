# Library: a list with the term open beside it

Decided on 2026-12-19 from a prototype round at `/proto/library`. The prototype is deleted.

## Decision

- "Reader". From 1024px up, the Library is two panes: the list (304px) stays put and the term
  opens beside it as you move with `j`/`k`, the arrows or the mouse. `Enter` opens the full page.
  The page is 1024px wide instead of 768px, and each pane scrolls on its own.
- Below 1024px there is no second pane. The list fills the page and a tap opens the term.
- Every deck shows its terms, whether or not it feeds new cards. A deck's switch sits in its
  sticky header.
- A row shows the name and one fact: "due", the time until the next review, or "off" when
  suspended. A new term shows nothing.
- One row of filters on top: All, Due, Studying, New, Explained, Suspended. One at a time,
  combined with the search. `F` goes to the next, `Shift+F` to the previous.
- Filter counts follow the search, and each keeps room for its full number, so the row holds still.
- The open term stays open when a new filter includes it. Otherwise the first match opens.
- Coming back from a term restores the search, the filter and the focused row.
- Demos load with the app, not lazily (about 1 kB each, gzipped). Loaded late, a demo grew from
  50px to its full height and pushed the text below it down on every move through the list.

## Rejected

- "Current": decks fold open and shut in one column with a status badge per row. Reading a term
  means leaving the list.
- "Index": every term from A to Z in two columns with a letter bar. Dense, but it drops the decks,
  and reading still means leaving the list. Its filters moved into Reader.
- "Progress": a progress overview per deck, one deck open at a time. Finding a term takes a step more.
- Reserving a fixed height for a loading demo: the height changes with the demo and the width.
