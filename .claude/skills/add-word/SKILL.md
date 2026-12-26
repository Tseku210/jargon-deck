---
name: add-word
description: Add a word to the deck, from choosing it to keeping one demo. Use when the user wants to add, choose or draft words or terms, compare or iterate on demo versions in the lab, or says "keep 2", "more like 1", "mix 1 and 3" about a demo.
---

# Add a word

One word at a time: choose, draft, compare demos in the lab, iterate, keep one. How to write the
content and a demo is in `CLAUDE.md` ("Writing the content", "Writing a demo"). This file is the order
of work.

| The user says | Do |
| --- | --- |
| `/add-word` | Take the next word in `notes/words.md`. If "Next" is empty, choose words first. |
| `/add-word <word>` | Draft that word and build 3 demos. `x5` after it builds 5, the most. |
| pastes notes with words | Choose. |
| "more like 2" | A new round around demo 2. |
| "2 with 3's ending" | A new demo that mixes them, beside the old ones. |
| "keep 2" | Keep. |

## 1. Choose

`notes/words.md` is the list: what is next, what is for later, what was turned down and why.

1. Save pasted notes to `notes/inbox/<yyyy-mm-dd>-<topic>.md`.
2. Offer the words as a multiple choice question. Say what each one means in a line, and which ones
   would make a weak demo. Include matching name-only words from `src/content/aiforui.ts`.
3. Write the choice to `notes/words.md` with each slug. For a name-only word, copy its slug from
   `aiforui.ts`. A slug can never change once the word is live, so get it right here.

## 2. Draft

1. Read the sources. Don't write facts from memory.
2. Write `lab/words/<slug>/word.tsx`: an `AuthoredTerm` without `Demo` and `demoCaption`. Never put a
   draft in `src/content/terms/`. Every file there is live and goes into the review queue.

## 3. Compare

1. Before any code, list the demos: a name and a one-line idea for each. They must differ in kind, not
   in colour or wording. Change at least one of these each time: a loop or something you press; the
   scene (the real system or an everyday one); what it shows (why the problem happens, what goes wrong
   without it, or where its limits are). If two are close, replace one. A set has at least one loop and
   one you can press, unless the word rules one out.
2. Write each as `lab/words/<slug>/<n>-<name>.tsx`. Export the component as default and a `variant`
   (`lab/variant.ts`). Import from `@/demo-kit` and use DESIGN.md roles only.
3. Check with `npx tsc -p lab`. Then open every demo at desktop width, phone width and in dark mode:
   watch every beat, press every control. The demo's height must not change while it runs, nothing may
   scroll sideways, and the console must be clean. Under reduced motion a loop must show its steps.
4. Give the user `http://localhost:<port>/lab/?word=<slug>` and a table: demo, what it shows best, what
   it costs. Then stop. The choice is the user's. Don't name a favourite unless asked.

In the lab, the number keys and arrows switch demos and `P` shows the page in a phone-sized frame.

## 4. Iterate

- New versions get the next free number. Leave the old ones until the user keeps one, so "2 was
  better" costs nothing.
- Changes to the definition, example and cues go in `word.tsx` in the same round.
- If there are more than 5 demos, ask which to drop.

## 5. Keep

1. Copy `word.tsx` to `src/content/terms/<slug>.tsx` and the chosen demo to `<slug>.demo.tsx`. In the
   term file, import the demo, set `Demo`, and move `variant.caption` to `demoCaption`. In the demo file,
   drop the `variant` export. Change both to relative imports, as in `available-to-promise.tsx`.
2. Delete `lab/words/<slug>/`.
3. In `notes/words.md`, move the word to "Added", with the kept demo and one line on why each other
   demo lost.
4. Run `npm run ds:check`, `npm test` and `npm run build`. Open `/terms/<slug>` and use the demo.
5. Offer to commit (`feat(content): add <word>`), then to deploy. Do neither unasked.

Don't commit `lab/words/`. It holds unfinished work only.
