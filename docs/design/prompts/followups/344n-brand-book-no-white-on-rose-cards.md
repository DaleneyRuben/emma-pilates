# Follow-up 344n: no white on the rose cards, two options

Targets: the 344 sample in `design/system/marca-344/`. On the boards whose Rosa empolvado #DABDB8 card has white elements, the row shows **Antes | Opción A | Opción B**.

Written 2026-12-18. The owner finds the white elements inside the rose cards out of place («el blanco no pega nada»). They are:
- the «Cancelar reserva» button ([344m](./344m-brand-book-cacao-pills-and-card-action.md));
- the white tags «Próxima · lun 30», «En 3 días», the date and «Falta tomar asistencia»;
- the «+2 clases más sin asistencia ›» chip;
- the «Ver QR» box;
- the bookings track on the staff class card.

**Both options are proposals; neither is approved.** Everything else on these boards is their 1.7.0 look, with rosa cacao (344l, 344m).

## Opción A «como la instructora»

No boxes on the card, like the staff's «PRÓXIMA» on `E-I01`.

| Element | What it becomes |
|---|---|
| Tags | Plain cacao text in the eyebrow style: Fira SemiBold 14, uppercase, .12em tracking («PRÓXIMA · LUN 30», «EN 3 DÍAS», «MARTES 1 DE DICIEMBRE», «FALTA TOMAR ASISTENCIA»). |
| «+2 clases más sin asistencia ›» | A cacao text link with its arrow, Fira SemiBold 14, 44 px touch area. |
| «Cancelar reserva» | A button with no fill: 1 px cacao outline, cacao label, 44 px tall. |
| «Ver QR» | The QR icon in cacao with no box, keeping its 60 px tap area. The thumbnail is an icon, not a scannable code; the real QR opens on its own screen (`E-D36T`), so it needs no white square here. |

## Opción B «tono sobre tono»

The same shapes, filled with the soft rose #EFE1DD instead of white, with cacao text (6.41:1).

| Element | What it becomes |
|---|---|
| Tags | #EFE1DD fill, cacao text, no outline. |
| «+2 clases» chip | #EFE1DD fill, cacao text, no outline. |
| «Cancelar reserva» | #EFE1DD fill with cacao text, and it **keeps its 1 px cacao outline**. #EFE1DD on #DABDB8 is only about 1.2:1, so without the outline it would not read as a button. |
| «Ver QR» box | #EFE1DD. |

## The bookings track (E-H12c)

The staff class card's progress track was white with a Plomo fill (344k open question 17). In both options it is a #EFE1DD track with a cacao fill.

## Boards

| Board | Base | White elements |
|---|---|---|
| `C02` | 1.7.0 (approved) | «En 3 días» |
| `C04` | 1.7.0 (approved) | date tag |
| `C05g` | 344k | «Próxima · lun 30», «Cancelar reserva» |
| `E-D35T` | 344k | «Ver QR» box |
| `E-H12c` | 344k | bookings track |
| `E-I14c` | 344k | «Falta tomar asistencia», «+2 clases más sin asistencia ›» |

Every other board stays as it is. The 344k boards keep their open-question labels.
