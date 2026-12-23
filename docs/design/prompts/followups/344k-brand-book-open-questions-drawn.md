# Follow-up 344k: the open questions of 344j, drawn as proposals

Targets: the 344 sample in `design/system/marca-344/`. It adds twelve real boards, each drawn twice: «Antes» and «1.7.0 propuesta».

Written 2026-12-18. Rather than answer [344j](./344j-brand-book-1-7-0-table-of-changes.md)'s open questions in text, the owner wants to see them, as she saw the five approved screens. **Nothing here is approved.** Each proposal is what the 344 rule gives, as 344j lists it.

## The boards

These are real boards from `design/`: the fewest that together show all nineteen questions. Both apps, phone, tablet and Android tablet are covered.

| Board | App, device | Open questions it shows |
|---|---|---|
| `E-H12c` | Staff, phone: book a client into a class (sheet open) | 2, 3, 4, 7, 13, 14, 17, 18, 19 |
| `C01b2b` | Client, phone: sign up with every error | 5, 9, 11 |
| `C18s` | Client, phone: Perfil scrolled to the bottom | 6, 8 |
| `C18l` | Client, phone: Perfil, «¿Cerrar sesión?» | 3, 8, 13, 14, 18 |
| `C05g` | Client, phone: Mis reservas with a toast | 9, 19 |
| `C05d2` | Client, phone: Historial loading | 16, 19 |
| `C02v` | Client, phone: promotion viewer | 15 |
| `E-I14c` | Staff, phone: classes without attendance | 3, 12, 13, 14, 18, 19 |
| `E-D06c` | Staff, phone: review a payment | 4, 7 |
| `E-M12` | Staff, phone: my pay | 4, 9, 17 |
| `E-D35T` | Staff, tablet: salary detail (list and detail) | 1, 4, 10 |
| `E-D31pT2` | Staff, Android tablet: salaries by period | 1, 4 |

Each board's header lists its numbers. The generator checks that every number matches the table's signal for that role in the board, and that every question is on some board.

## Everything else follows 344j exactly

On these boards every decided role is drawn as 344j decides it. Making the generator do that on boards beyond the five approved ones took four fixes:

- **A main card with two background images:** both images become light, so the card is flat #DABDB8.
- **Selected rows:** a selected row whose `style` is not the first attribute keeps Rosa profundo.
- **Count badges:** a badge with a number in it stays Rosa profundo. Only initials go soft.
- **Solid buttons:** a solid button tagged `boton` gets the primary button's 19 px Bold label, the same as one tagged `boton-solido`.

The independent check (round 15) found five more, all fixed:
- **The Android tablet tab bar:** it loses its active disc like the others.
- **A list row with a link («Cambiar»):** only the link is Rosa profundo, never the whole row.
- **Small round outlined buttons («Llegó»):** they follow «Botón chico con borde», 1 px #C8A09D.
- **Initials drawn at 12 px:** they become Fira SemiBold 14.
- **The labels:** `E-H12c` now lists 7 and `C01b2b` lists 9.

Two proposals failed legibility as the bare rule drew them. The owner had her recommendations drawn, still as proposals:
- **16, loading skeletons:** the main card's placeholder is #DABDB8 with #EFE1DD bars, like the loaded card. List placeholders are #EFE1DD.
- **17, chart bars:** the segments and their legend dots are Plomo, Rosa empolvado and Rosa profundo, with the amounts written next to them.

The divider on the main card becomes #C8A09D, under 9 (owner, 2026-12-18).

Two more proposals need a step of their own:
- **12:** on the light main card, the translucent white chips become #FFFDFA with a 1 px Plomo outline.
- **19:** the branch image is recoloured to #C8A09D with an SVG colour filter.

The five approved screens stay byte-identical.

## Canvas

The order is:
1. «Tabla de cambios» and the system board.
2. The five approved screens.
3. The twelve proposal rows, each **Antes | 1.7.0 propuesta**, titled «344k · propuesta sin aprobar · preguntas …».
