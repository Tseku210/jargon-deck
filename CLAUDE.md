# Jargon Deck

A personal spaced-repetition site for technical terms. Each term has an original
explanation and a small interactive demo. Reviews sync through Cloudflare D1.

## Adding terms (the main job in this repo)

Use the `add-word` skill (`.claude/skills/add-word/SKILL.md`). In short:

1. **Choose.** `notes/words.md` lists the words: next, later, added. Raw pastes go to
   `notes/inbox/<yyyy-mm-dd>-<topic>.md`.
2. **Draft** the text in `lab/words/<slug>/word.tsx`.
3. **Compare** 3 different demos (5 at most) in the lab: `/lab/` on the dev server. It is never built or
   deployed.
4. **Iterate** until the user keeps one. The user picks, not you.
5. **Keep** it: the word moves to `src/content/terms/<slug>.tsx` and `<slug>.demo.tsx`, and its lab folder
   is deleted. Commit, then deploy when the user asks.

Upgrading an aiforui stub: use the stub's exact slug (`aiforui-<anchor>`), so the review history carries
over. Write your own explanation and demo. Never copy aiforui's text or demos; keep its link in `sources`.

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

- A demo makes the term's effect visible. It is one of two kinds:
  - A **loop**: a short scene (about 10–15 s) that plays by itself in captioned beats, using
    `LoopPlayer` from `src/demo-kit/`. Each beat's caption says what just happened, in plain words.
    The player pauses, replays, seeks to a beat, stops off-screen, and steps through settled beats
    under reduced motion. The `Scene` draws one frame from `t` and holds no state. Write a `summary`
    for screen readers. Copy `available-to-promise.demo.tsx`.
  - An **interactive** mock: a before and after to flip between, or a control to move. Give it a
    `demoCaption` that says, in one line, what to notice; the demo must show exactly that.
- Prefer a small mock of a real situation (a shelf, a cart, a ledger, a network log) over an
  abstract diagram.
- Write an `example`: one everyday situation with real numbers or names that fits the definition.
  It shows under the definition on the answer side and on the term page, never on the question side.
- Use the primitives in `src/demo-kit/`. Self-contained: no network, no global state.
- Keyboard accessible; respect `prefers-reduced-motion`.

## Running and checking

- `npm run dev`: Vite with the Cloudflare plugin. Local D1 lives in `.cloudflare/state` (delete it to reset).
  The schema bootstraps itself from `migrations/0001_init.sql` on the first API call.
- `npm run lint`: the design-system validator (Oxlint plus `DESIGN.md` and `*.meta.ts` rules).
  It checks the `.tsx` and `.css` files in `src/`, and the hook in `.claude/settings.json` runs it on each
  one you edit. Neither covers `lab/`: a lab demo is first checked at Keep. Edit tokens in
  `DESIGN.md`, then `npm run ds:theme`; never edit `src/theme.css`.
- `npm test`, `npm run build`. Prefix them with `taskpolicy -c utility` on macOS.
- Use `cf`, never Wrangler. Do not deploy unless the user asks.

The project was called termdeck. The Cloudflare Worker and D1 database are `jargon-deck`; the
`termdeck.*` localStorage keys keep the old name so saved settings survive.
