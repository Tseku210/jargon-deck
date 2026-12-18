# termdeck

A personal spaced-repetition site for technical terms. Each term has an original
explanation and a small interactive demo. Reviews sync through Cloudflare D1.

## Adding terms (the main job in this repo)

The user pastes terms, often with notes from a project. For each term:

1. Save the raw paste to `notes/inbox/<yyyy-mm-dd>-<topic>.md` if it is new material.
2. Write `src/content/terms/<slug>.tsx` (the `AuthoredTerm` shape in
   `src/content/types.ts`) and, when a demo helps, `src/content/terms/<slug>.demo.tsx`.
   Copy the shape of `available-to-promise.tsx` and its demo.
3. Upgrading an aiforui stub: use the stub's exact slug (`aiforui-<anchor>`), so the
   review history carries over. Write your own explanation and demo. Never copy
   aiforui's text or demos; keep its link in `sources`.
4. Run the build and tests, open the term page in the browser, and use the demo.
5. Commit, then deploy when the user asks.

### Slugs

A slug is the review-history key. Never rename or delete a slug that may have
reviews. To retire a term, suspend its cards in the app.

### Writing the content

- `definition`: one or two plain sentences. No jargon that is not itself a term here.
- `cues`: at least two. Each is a situation in plain words that calls for the term,
  written the way you would notice the problem before you knew the word. A cue must
  not contain the term or its aliases. Vary the angle: a symptom, a bug report, a
  design question.
- `mine`: where it shows up in the user's own work, with their names for things.
- `askAgent`: a prompt the user could give an agent once they know the term.
- `sources`: primary or high-trust sources.

### Writing a demo

- A demo shows a before and after the user can flip between, or a control they can
  move, so the term's effect is visible. Prefer a small mock of a real UI or system
  (a cart, a ledger, a network log) over an abstract diagram.
- Use the primitives in `src/demo-kit/`. Self-contained: no network, no global state.
- Keyboard accessible; respect `prefers-reduced-motion`.
- `demoCaption` says, in one line, what to notice. The demo must show exactly that.

## Running and checking

- `npm run dev`: Vite with the Cloudflare plugin. Local D1 lives in `.cloudflare/state` (delete it to reset).
  The schema bootstraps itself from `migrations/0001_init.sql` on the first API call.
- `npm run lint`: the design-system validator (Oxlint plus `DESIGN.md` and `*.meta.ts` rules).
  It runs after every edit through the hook in `.claude/settings.json`. Edit tokens in
  `DESIGN.md`, then `npm run ds:theme`; never edit `src/theme.css`.
- `npm test`, `npm run build`. Prefix them with `taskpolicy -c utility` on macOS.
- Use `cf`, never Wrangler. Do not deploy unless the user asks.
