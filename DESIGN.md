---
name: termdeck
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

# shadcn/ui names, kept so components pasted from the registry still render.
# Deprecated: rewrite them to the role on the right when you touch the file.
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

# shadcn/ui size names mapped onto ours, deprecated the same way.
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

spacing: tailwind-default
---

# termdeck design system

Calm and precise, like a developer tool: monospace interface, square edges,
hairline borders, and a key for every action. The review card owns the screen;
everything else steps back. Light and dark follow the system setting. Components use roles only,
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
- **display** 40/46: The term on the front of a review card, the due count on Today.

## Shape and depth

Square everywhere (the shadcn Lyra style). Depth comes from surface and border,
not shadow.

- **rounded-none** 0: Every button, input, card, panel and demo frame.
- **rounded-pill** 9999px: Status dots only.
- **shadow-overlay**: Menus, the search palette and toasts that float over content.

## Motion

- **duration-fast** 120ms: Hover, press, color changes.
- **duration-moderate** 240ms: Revealing an answer, moving between cards.
- Every animation stops under `prefers-reduced-motion`.

## Spacing

Tailwind's default 4px scale. Prefer 1, 2, 3, 4, 6, 8, 12 and 16.

## Keyboard

Every action has a key, and the key is shown next to it as a mono hint in
brackets: `[R] REVIEW`, `[SPACE] SHOW`, `[1] AGAIN`. Use the `KeyHint` component.

- Everywhere: `T` Today, `R` Review, `L` Library, `,` Settings, `/` Search,
  `?` key help, `Esc` back.
- Lists: `↑` `↓` or `j` `k` move, `Enter` opens.
- Review: `Space` reveals, `1`–`4` grade, `U` undo, `D` toggles the demo.
- Single-letter keys never fire while a text field has focus.
- The focused row or control always shows the `accent` focus ring.

## Components

Reusable components live in `src/components/ui/` (shadcn, Lyra style, Base UI).
Each has a `<name>.meta.ts` beside it that says when not to use it and its limits.

Button, Card, Badge, Switch, ToggleGroup, Input, Progress, KeyHint. Toggle exists
only as ToggleGroup's building block.
