---
name: Jargon Deck
description: A calm, keyboard-first spaced-repetition app for technical terms. Developer-tool feel, one thing on screen at a time.
modes: [light, dark]

primitives:
  gray.0: "oklch(1 0.005 270)"
  gray.25: "oklch(0.985 0.005 270)"
  gray.50: "oklch(0.97 0.005 270)"
  gray.100: "oklch(0.94 0.005 270)"
  gray.200: "oklch(0.90 0.005 270)"
  gray.400: "oklch(0.70 0.005 270)"
  gray.450: "oklch(0.62 0.005 270)"
  gray.500: "oklch(0.535 0.005 270)"
  gray.600: "oklch(0.47 0.005 270)"
  gray.700: "oklch(0.33 0.005 270)"
  gray.800: "oklch(0.27 0.005 270)"
  gray.900: "oklch(0.185 0.005 270)"
  gray.950: "oklch(0.155 0.005 270)"
  gray.975: "oklch(0.13 0.005 270)"
  blue.400: "oklch(0.72 0.14 258)"
  blue.500: "oklch(0.53 0.20 262)"
  red.400: "oklch(0.72 0.15 25)"
  red.500: "oklch(0.56 0.20 27)"
  amber.400: "oklch(0.80 0.14 75)"
  amber.500: "oklch(0.58 0.15 65)"
  green.400: "oklch(0.76 0.15 155)"
  green.500: "oklch(0.55 0.14 155)"

roles:
  surface-page: { light: gray.25, dark: gray.975 }
  surface-raised: { light: gray.0, dark: gray.950 }
  surface-sunken: { light: gray.50, dark: gray.900 }
  content-primary: { light: gray.900, dark: gray.50 }
  content-secondary: { light: gray.600, dark: gray.400 }
  content-tertiary: { light: gray.500, dark: gray.450 }
  content-on-accent: { light: gray.0, dark: gray.975 }
  border-default: { light: gray.100, dark: gray.800 }
  border-strong: { light: gray.200, dark: gray.700 }
  accent: { light: blue.500, dark: blue.400 }
  danger: { light: red.500, dark: red.400 }
  grade-hard: { light: amber.500, dark: amber.400 }
  grade-easy: { light: green.500, dark: green.400 }

# shadcn/ui names. The theme does not define them: a component added from the
# registry must be rewritten to the role on the right (the validator says which).
# shadcn's own `accent` (a gray hover surface) clashes with ours: rewrite
# `bg-accent` / `text-accent-foreground` from the registry to `bg-surface-sunken` / `text-content-primary`.
aliases:
  background: surface-page
  foreground: content-primary
  card: surface-raised
  card-foreground: content-primary
  popover: surface-raised
  popover-foreground: content-primary
  primary: accent
  primary-foreground: content-on-accent
  secondary: surface-sunken
  secondary-foreground: content-primary
  muted: surface-sunken
  muted-foreground: content-secondary
  accent-foreground: content-primary
  destructive: danger
  border: border-default
  input: border-strong
  ring: accent

# shadcn/ui size names, rewritten the same way.
scaleAliases:
  rounded: { sm: none, md: none, lg: none, xl: none, 2xl: none, 3xl: none, 4xl: none }
  text: { xs: caption, sm: caption, base: body, lg: lead }

fonts:
  sans: "'Geist Variable', ui-sans-serif, system-ui, sans-serif"
  mono: "'JetBrains Mono Variable', ui-monospace, 'SF Mono', Menlo, monospace"

typography:
  caption: { size: 13px, lineHeight: 18px }
  body: { size: 16px, lineHeight: 24px }
  lead: { size: 20px, lineHeight: 30px }
  title: { size: 28px, lineHeight: 34px, letterSpacing: -0.01em }
  display: { size: 40px, lineHeight: 46px, letterSpacing: -0.02em }

rounded:
  none: 0px
  pill: 9999px

shadows:
  overlay: "0 8px 24px -6px oklch(0 0 0 / 0.18)"

durations:
  fast: 120ms
  moderate: 240ms
  flip: 450ms

easings:
  flip: cubic-bezier(0.32, 0.72, 0, 1)
  out-expo: cubic-bezier(0.19, 1, 0.22, 1)
  out-quad: cubic-bezier(0.25, 0.46, 0.45, 0.94)

spacing: tailwind-default
---

# Jargon Deck design system

Calm and precise, like a developer tool: monospace interface, square edges,
hairline borders, and a key for every action. The review card owns the screen;
everything else steps back. Light and dark follow the system setting unless the header's theme toggle picks one (`data-theme` on `<html>`, per device). Components use roles only,
never primitives, and never `dark:` overrides: dark mode is the same roles pointing
at other primitives.

Edit the front matter, then run `npx tsx scripts/ds-theme.ts` to regenerate
`src/theme.css`. Never edit `src/theme.css` by hand.

## Surfaces

- **surface-page**: The page background behind everything.
  - Use: `<body>`, the area around the review card.
- **surface-raised**: Things that sit on the page.
  - Use: The review card, panels, menus, toasts.
- **surface-sunken**: Wells inside a raised surface.
  - Use: Demo frames, the cue well, inputs, hovered rows and ghost buttons.

## Content

- **content-primary**: Text you read.
  - Use: The term, definitions, body copy, headings.
- **content-secondary**: Text that supports the primary text.
  - Use: Demo captions, "In your project", descriptions under a setting.
- **content-tertiary**: Labels and metadata, one line each.
  - Use: Deck names, "Due 3", timestamps, key hints, field labels.
- **content-on-accent**: Text and icons on an `accent` fill.
  - Use: The label of a primary button.

## Borders

- **border-default**: Edges and dividers.
  - Use: Card outlines, list separators.
- **border-strong**: Edges that need to be found.
  - Use: Inputs, hovered cards, the segmented-control track.

## Accent and danger

- **accent**: The one action that moves you forward, and focus.
  - Use: Primary button, links, the focus ring, the "Good" grade.
- **danger**: Something went wrong or is lost.
  - Use: The "Again" grade, error messages, destructive actions.

## Grade colours

Each grade has a colour, so a swipe says which grade it will commit: Again is
**danger**, Good is **accent**, and two roles cover the rest. Use them only to
mark a grade, never for other status.

- **grade-hard**: The "Hard" grade.
  - Use: The swipe stamp and the edge of the Hard zone while a drag sits in it.
- **grade-easy**: The "Easy" grade.
  - Use: The swipe stamp and the edge of the Easy zone while a drag sits in it.

## Type

Two families with separate jobs:

- **Mono** (JetBrains Mono) is the interface and the default: nav, labels, deck
  names, counts, dates, key hints, buttons, and the term itself on a review card.
- **Sans** (Geist) is for reading: definitions, explanations, cues, `mine` notes
  and demo captions. Set it with `font-sans` on the text block.

- **caption** 13/18: Labels, deck names, key hints, chips.
- **body** 16/24: UI text and lists.
- **lead** 20/30: The definition or explanation on a revealed card.
- **title** 28/34: Page headings.
- **display** 40/46: The term on the front of a review card.

## Shape and depth

Square everywhere (the shadcn Lyra style). Depth comes from surface and border,
not shadow.

- **rounded-none** 0: Every button, input, card, panel and demo frame.
- **rounded-pill** 9999px: Status dots only.
- **shadow-overlay**: Menus, the search palette and toasts that float over content.

## Motion

- **duration-fast** 120ms: Hover, press, color changes.
- **duration-moderate** 240ms: Moving between screens and small reveals.
- **duration-flip** 450ms with **ease-flip**: Turning the review card. The curve is steep, so the
  answer shows after 72ms; the rest is the settle. Don't shorten it to feel faster.
- **ease-out-expo**: Anything entering or leaving: the next card rising, a graded card thrown off.
- **ease-out-quad**: The deck appearing at the start of a session. Gentler than expo, so the pile
  can be seen dropping in behind the card.
- Every animation stops under `prefers-reduced-motion`.

## Spacing

Tailwind's default 4px scale. Prefer 1, 2, 3, 4, 6, 8, 12 and 16.

## Keyboard

Every action has a key, and the key is shown next to it as a mono hint in
brackets: `[R] REVIEW`, `[SPACE] SHOW`, `[1] AGAIN`. Use the `KeyHint` component.

- Everywhere: `T` Today, `R` Review, `L` Library, `,` Settings, `/` Search,
  `?` key help, `Esc` back.
- Lists: `↑` `↓` or `j` `k` move, `Enter` opens.
- Today: `Enter` starts the review. The map moves like a list.
- Library: `F` next filter, `Shift+F` previous.
- Review: `Space` reveals, `1`–`4` grade, `U` undo, `D` toggles the demo.
- Single-letter keys never fire while a text field has focus.
- The focused row or control always shows the `accent` focus ring.

## Components

Reusable components live in `src/components/ui/` (shadcn, Lyra style, Base UI).
Each has a `<name>.meta.ts` beside it that says when not to use it and its limits.

Button, Card, Badge, Switch, ToggleGroup, Input, Progress, KeyHint. Toggle exists
only as ToggleGroup's building block.
