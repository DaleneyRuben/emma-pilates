# Follow-up — No-shows in the client's Historial

Targets:

- `design/client/phone/`: new `C05d6-historial-con-una-falta` and `C05d7-historial-mes-solo-faltas`, next to `C05d5`, and their places in `canvas.json`.
- `design/client/tablet/`: `07T Historial de Clases (Tablet)`.

Written on 2026-12-04. The owner picked option A of the proposal «Propuesta · faltas en el historial» (board `A-etiqueta`).

## Why

Every booking uses a class of her plan, and a no-show never gives it back. Today Historial lists only the classes she attended, so a client cannot see where her missing classes went. A late cancellation does not exist (the app refuses a cancellation inside the window), so a no-show is the only other case.

## The change

1. **A no-show sits in its date order inside its month**, in the same row as an attended class, with two differences:
   - Its class-type disc is muted: 45 % opacity and greyed (`grayscale(.6)`).
   - It carries an outline label «No asististe» on the right: a 1.5 px rosa 400 `#CDA697` rule, pill radius, 4 × 10 padding, 12 pt Work Sans 700 in rosa 600.
   - A screen reader hears «no asististe» at the end of the row.
2. **The month's count** names the no-shows apart: «2 clases · 1 falta», with «N faltas» for more than one. A month with only no-shows reads «1 falta» or «2 faltas», with no «0 clases».
3. **The hero** «Has asistido a N clases desde …» still counts attended classes only.
4. **Under the hero**, a 13 pt centred line, 8 pt in from the sides: «Las faltas también descuentan una clase de tu plan.» It shows only when at least one no-show is listed.
5. **On a tablet** (`07T`), each class card gets the same treatment: the muted disc and the label on the card's right, the note under the hero, and the month strip's count.

The boards:

- `C05d6 · Historial · con una falta`: `C05d` with a Reformer Pilates class on vie 20 nov · 18:30 (Camila Rojas · Achumani) missed in Noviembre. Noviembre reads «2 clases · 1 falta», and the note sits under the hero.
- `C05d7 · Historial · un mes solo con faltas`: `C05d6` with a Diciembre 2026 month above Noviembre that holds only one missed class (mié 2 dic · 09:00, Mat Pilates, Daniela Ortiz · Achumani) and reads «1 falta».
- `07T`: the same missed class on vie 20 nov, as a card in Noviembre's grid, with «2 clases · 1 falta» and the note.

## Unchanged

- `C05d`, `C05d2`–`C05d5`, `05T` and `07Te`: a history with no no-shows looks as it does today.
- The staff assistant's client history (`E-R10`), which lists attended classes only.
- The rows' type, spacing, order and every other piece of these boards.
