# Follow-up 344m: cacao on the card's white pills, and «Cancelar reserva» as a button

Targets: the 344 sample in `design/system/marca-344/` and the 1.7.0 table of [344j](./344j-brand-book-1-7-0-table-of-changes.md).

Written 2026-12-18. The owner approved [344l](./344l-brand-book-rosa-cacao-on-rosa-empolvado.md)'s «rosa cacao» #6A4643 as the 1.7.0 look for text, icons and links on Rosa empolvado #DABDB8 surfaces. This follow-up makes two more changes and nothing else.

## 1. White pills on a Rosa empolvado card

The white pills on a #DABDB8 card take cacao text #6A4643, which is 8.05:1 on #FFFDFA. A pill that has an outline takes a 1 px cacao outline too, so the pills and the new button below are one family.

The pills: «Próxima · lun 30», «En 3 días», the date pill, the staff chips («Falta tomar asistencia», «+2 clases más sin asistencia ›») and the «Ver QR» label.

The progress track on the staff card is not a pill and keeps its Plomo fill (344k proposal 17).

## 2. The in-card action without an arrow

On the class card in Mis reservas (`C05g`), «Cancelar reserva» read as plain text, not as something to tap. It becomes a small white button:

| Property | Value |
|---|---|
| Fill | #FFFDFA |
| Outline | 1 px cacao |
| Label | cacao, Fira SemiBold 14 |
| Corners | radius 999 |
| Height | 44 px |

It still opens today's confirmation. The card under it gets the same 20 px bottom padding as its sides; the old 4 px was only there for a text link's 44 px touch area.

The generator applies this to every link on a #DABDB8 card that has no arrow, no fill and no tag of its own, and it stops if that set is anything other than «Cancelar reserva». Among the sample boards that is the only such action. The others are:
- **Links with an arrow:** «Ver mi reserva ›», «Ver la lista ›» and «Tomar asistencia ›» stay links.
- **Already a white pill:** «+2 clases más sin asistencia ›».
- **«Ver QR»** is a tappable QR thumbnail in a white box.

The phase 2 conversion applies the same rule to every board that shows the class card with «Cancelar reserva» (the C05 family).

## Canvas

The boards with a #DABDB8 card show **Antes | 1.7.0** again, and the separate «Propuesta cacao» look is gone:
- On the approved screens `C02`, `C04` and `E-I01`, the 1.7.0 board now includes cacao and this follow-up.
- On the 344k boards, «1.7.0 propuesta» includes them too. Their open questions stay open.

## Table

344j records cacao on rose surfaces in the rows for:
- the main card, the quick links, the text ink, the eyebrow, the in-card link, the card tag and the icons;
- a new row, «Acción dentro de la tarjeta principal sin flecha»;
- open question 12, whose proposal now matches the cacao pills.

Its exception about the link on the main card now names cacao.
