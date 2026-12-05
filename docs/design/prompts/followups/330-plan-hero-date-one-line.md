# Follow-up — Mi plan's hero keeps «Vence el …» on one line

Targets:

- `design/client/phone/`: `C12`, `C12c`, `C12c2`, `C12c3`, `C12d`, `C12d2`, `C12e`, `C12f`, `C12g`, `C12g2`, `C12g3`, `C12g4`, `C12h`, `C12h2`, `C12m`, `C12n` and `C12r` (every Mi plan board with the class ring on the main card).
- `design/client/tablet/`: `12T Mi Plan (Tablet)`.

Written on 2026-12-04. The owner wants the plan's end date on one line («Vence el mar 26 ene»). On the Android tablet the app wrapped it under the 240 px cap the boards draw, so the app dropped the cap (PR 442, item 10). The boards now follow the app.

## The change

On the main card, the row with the class ring and «Te quedan … · Vence el …» loses its `max-width: 240px`. In its place, the row keeps clear of the plank drawing by a right padding of 76 px: the drawing is 118 px wide and hangs 22 px past the card's edge, and the card has 20 px of padding (118 − 22 − 20). The text uses the rest of the card's width, so the date fits on one line on every phone and on the tablet.

## Unchanged

The ring, the copy, the plank drawing's place and size, and everything else on these boards.
