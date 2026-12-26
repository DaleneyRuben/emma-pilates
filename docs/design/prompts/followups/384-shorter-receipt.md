# Follow-up 384: a shorter receipt on Confirmar pago

From the owner's review (approved 2026-12-26 on a capture). The receipt's box took 320 points and «Ver desglose» started under the buttons.

Targets: `E-D04`, `E-D04a`, `E-D04b`, `E-D04d`, `E-D04f`, `E-D06`, `E-D06a`, `E-D06b` and `E-D39` in `design/staff/phone`; `E-D02T`, `E-D04T` and `E-D39T` in `design/staff/tablet`. None is new.

- **The box is 240 points high**, with the photo or with the skeleton. The photo keeps its proportions, whole inside it, and «Ampliar» opens it full screen as today.
- On a 390 point phone, with the title in one line, «Ver desglose» shows whole over the buttons without a scroll. A long name takes a second line, and the notice «Confirmaste el pago de …» stands over the amount: with either, it starts lower and the page scrolls.
- The three tablet boards drew the box at 100 and 188 points while the app had 320. They now draw what the app does.

## Untouched

Every text, the buttons, the foot's fade and the full screen photo (`E-D04g`).

## How it was applied

By script: the box's height on 12 boards.
