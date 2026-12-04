# Foundations

The rules behind the prototype in `design/everyfield-ui.html`. Every value is a token in [`tokens.css`](tokens.css), and
the token file and the prototype are the reference for values. This page keeps only the rules for using them.

## Color roles

Each hue has one job. Token names stay generic so a hue can change later without renaming code.

| Hue token | Role |
|---|---|
| `green` | healthy, committed, positive, growth |
| `blue` | measured, actual, information |
| `amber` | attention, waiting, draft |
| `magenta` | risk, gap, overdue |
| `violet` | categories, Evry, top finding |
| `teal` | categories only, such as pipeline stages |

- **600 and 700** for text and icons on a tint or a card.
- **500** for fills, dots, bars and progress. Text on a 500 fill is ink, never white.
- **300** for hatch lines on planned or estimated values.
- **100** for tints behind badges, chips and icon tiles; **50** for washes behind large areas.

`--ef-amber-display` is for large attention numbers only, never below 24px. Every text token passes 4.5:1 on every
surface; do not add a lighter grey for text. Cream is for marketing, never app backgrounds, surfaces or hover states.
New-growth (green 500) is a fill, never text. Emails always use the light palette.

## Gradient cards

The gradient card (`InsightCard`) is the signature surface. Use at most two per page, and only for one finding the
person should act on. All four tones carry ink text and look the same in light and dark mode.

| Tone | Use |
|---|---|
| `field` | default and growth |
| `sky` | neutral findings |
| `sage` | the most important summary on a page |
| `rose` | risk and needs attention |

## Type

| Family | Use |
|---|---|
| DM Serif Display | headings and large numbers at 24px and above |
| DM Serif Text | headings and numbers below 24px |
| DM Sans | everything else, including table numbers |

Wiki and help articles cap their text at 700px and center it in the card.

## Icons

Hugeicons, stroke rounded, free set only. Every icon-only button needs an accessible name.

## Layout

The main app is desktop only. Phone layouts exist only for door check-in, the follow-up call and pages opened from an
email link; sign-in and onboarding use a bare shell. See [screens.md](screens.md).

## Accessibility rules

- Text meets 4.5:1. Large numbers (24px and up) may use 3:1.
- Every interactive element shows the `--ef-focus` ring on keyboard focus only (`:focus-visible`); on gradient cards the
  ring is ink. Text inputs show focus on the whole field.
- Closed menus, panels and dialogs are inert, so Tab never lands inside them.
- Anything that appears on hover also appears on focus.
- A failed load never looks like an empty list. Say what failed, keep the last known time, and offer "Try again".
- "Not recorded" is different from 0. Show "Not recorded" until someone enters a number.
- Overlays close with Esc. Settings and Feedback are dialogs with `aria-modal`.
- Nothing depends on motion to make sense; `prefers-reduced-motion` turns motion off.

## Brand (approved 2026-10-20)

Sebastian approved this brand on 2026-10-20, drawn in `design/everyfield-ui.html` and `design/everyfield-marketing.html`.

- **Logo.** Ink on light surfaces, cream on ink and on photos. A new-growth symbol on white is only 1.5:1, so use
  new-growth only as a tile behind an ink symbol.
- **Marketing photos.** The grain and the dark overlay are CSS layers, never baked into the image. The phase-card rail
  uses the blurred colorful photos; a slot holding a colorful UI card gets a muted gradient; every other slot gets its
  own landscape photo, and no photo repeats on a page. On photos, the primary button is cream with ink text and the
  focus ring is cream.
- **Brand specimens** on the Foundations page (logo tiles, swatches, ramps, gradient cards) look the same in light and
  dark mode.
