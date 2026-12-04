# Blade & Co. Theme Guide

Classic barbershop, modern luxury. Premium, warm, masculine, calm, crafted.

## Color tokens
Defined once in `src/app/index.css` using shadcn/ui's semantic names. Use the token, never a raw hex, in components.

| Token | Hex | Use |
|---|---|---|
| background | #16161A | page background |
| card | #1F1F25 | cards, panels, inputs |
| foreground | #F4EFE6 | primary text |
| muted-foreground | #A8A39A | secondary text |
| primary | #C49A4A | buttons, links, highlights only |
| primary-hover | #D8B36A | primary hover |
| primary-foreground | #16161A | text on primary |
| border / input | white at 12% / 20% | dividers, field borders |
| ring | #C49A4A | focus ring |
| destructive | #C45A4A | errors |
| success | #5E9E72 | confirmations |

Rule: gold is rare. If everything is gold, nothing stands out.

## Typography
- Headings: Playfair Display (`font-display`), balanced wrapping
- Body and UI: Inter
- Labels: Inter, uppercase, wide letter spacing
- Prices, times and counts use tabular numbers

## Shape and spacing
- 8px radius on cards (`rounded-lg`), 6px on buttons and inputs (`rounded-md`)
- 1px borders instead of heavy shadows
- Lots of empty space; content width capped at `max-w-5xl`

## Components (`src/shared/ui`)
- Button: `default` (solid brass), `outline`, `ghost`; sizes `sm`, `default`, `lg`. Use `asChild` to style a link as a button.
- Card, Input and Field (label, control and inline error wired together)
- "Book Now" is in the header on every page.
- Booking steps: numbered progress bar (Service, Barber, Date & Time, Confirm).
- Time slots: chips; the selected date is brass.

## Interaction rules
- Every interactive element has a visible `focus-visible` ring.
- Motion is subtle and respects `prefers-reduced-motion`.
- Buttons are Title Case with specific labels ("Confirm Booking", not "Submit").
- Errors say how to fix the problem.
- Dates, times and prices go through `Intl` (`src/shared/lib/format.ts`).

## Voice
Short, confident, friendly. "Sharp cuts. Clean lines." / "Pick your barber. Pick your time."
