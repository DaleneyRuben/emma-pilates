# Follow-up 344l: «rosa cacao» for text on Rosa empolvado

Targets: the 344 sample in `design/system/marca-344/`. It adds a third look, «Propuesta cacao», to the ten boards that have text on a Rosa empolvado #DABDB8 surface.

Written 2026-12-18. The owner finds Plomo #4A4A4A text on the Rosa empolvado cards odd, close to black, on every card of that colour. **This is a proposal to show her, not approved.**

## The change

On a #DABDB8 surface, every text, icon and link becomes «rosa cacao» **#6A4643**, a deeper shade of Rosa profundo. The surfaces are the main card (`tarjeta-principal`) and the quick links on Inicio (`acceso`).

- **On the main card, cacao covers:**
  - the eyebrow;
  - the hour or title line;
  - the meta lines and their icons;
  - the in-card link («Ver mi reserva ›», «Ver la lista ›», «Tomar asistencia ›», «Ver QR» aside);
  - the staff pay card's text: label, amount and subtitle.
- **The quick links:** their labels and icons (the icon sits in a #EFE1DD disc).
- **Illustration lines:** the main card's line illustration also turns cacao, through an SVG colour filter. It reads as one family with the text, where Rosa profundo lines were fainter.
- **White pills on the card keep their own colours:** «En 3 días», the date pill, the staff chips, «Ver QR» and the progress track. Their text stays Plomo.
- **Everything off a #DABDB8 surface stays Plomo**, as 344i and 344k draw it.

## Contrast

| Pair | Ratio |
|---|---|
| #6A4643 on #DABDB8 | **4.65:1** |
| #6A4643 on #EFE1DD (quick-link icon discs) | 6.41:1 |

The 4.65:1 ratio passes 4.5:1 at every text size. #DABDB8 also appears where nothing is written on it, so nothing changes there: the loading placeholder on `C05d2` (344k proposal 16) and a chart segment and legend dot on `E-M12` (proposal 17).

## Boards

Each of these rows shows **Antes | Ahora | Propuesta cacao**. «Ahora» is the board's current look: «Alternativa pulida» on the approved screens, «1.7.0 propuesta» on the 344k boards.

| Board | Current look | #DABDB8 surface |
|---|---|---|
| `C02` | Alternativa pulida (approved) | main card, two quick links |
| `C04` | Alternativa pulida (approved) | main card (hour card) |
| `E-I01` | Alternativa pulida (approved) | main card |
| `C05g` | 344k propuesta | main card |
| `E-D06c` | 344k propuesta | main card (amount paid) |
| `E-D31pT2` | 344k propuesta | main card (to pay) |
| `E-D35T` | 344k propuesta | main card (you will pay) |
| `E-H12c` | 344k propuesta | main card |
| `E-I14c` | 344k propuesta | main card |
| `E-M12` | 344k propuesta | main card (pay total) |

The «Antes» and «Ahora» screens are unchanged. Only their header gains the third pill.
