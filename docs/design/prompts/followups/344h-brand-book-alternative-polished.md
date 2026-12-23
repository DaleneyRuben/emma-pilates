# Follow-up 344h: «Alternativa pulida»

Targets: the 344 sample in `design/system/marca-344/`, five new `pulida-…` boards (`C01h`, `C02`, `C03`, `C04`, `E-I01`).

Written 2026-12-18. The owner prefers the «Alternativa competitiva» of [344g](./344g-brand-book-competitive-alternative.md) and discards «Tu diseño» ([344f](./344f-brand-book-readable-text-plain-tabs.md)). «Alternativa pulida» is 344g with only these two changes.

## 1. The main card in Rosa empolvado

- The main card on `C02` («Tu próxima clase») and `E-I01` («Próxima»), and the hour card on `C04`, go from the soft tint `#EFE1DD` to the Brand Book's Rosa empolvado `#DABDB8` itself.
- They stay flat, with no shadow. The illustration stays and the text stays Plomo cálido.
- Plomo on `#DABDB8` is 5.04:1, which passes at every size on the card: the eyebrow, the time line, the meta and the in-card links («Ver mi reserva ›», «Ver la lista ›»). The white pills on the card («En 3 días», the `C04` date) keep their own background.

## 2. The quick links as flat boxes

- On `C02`, «Evaluación nutricional» and «Invita a una amiga» become flat boxes in the same `#DABDB8` as the card, with 20 px corners and no shadow or border.
- Their icon discs stay the soft `#EFE1DD`, slightly lighter than the box. The Plomo icons stay above 3:1.

## Nothing else changes

Every other part of the five screens is identical to 344g. The screen-area pixel difference after rendering (390 × 844) counts a pixel as changed when any colour channel differs by more than 8. The independent check measured the same numbers:

| Screen | vs 344g | vs Antes | 344g vs Antes |
|---|---|---|---|
| `C01h` | 0.0% | 14.6% | 14.6% |
| `C02` | 25.2%, only the card and quick-link area | 63.1% | 61.4% |
| `C03` | 0.0% | 64.1% | 64.1% |
| `C04` | 17.3%, only the hour card | 62.5% | 62.0% |
| `E-I01` | 19.7%, only the main card | 66.2% | 65.8% |

Every «pulida» board is at least as far from «Antes» as 344g is, so nothing drifted back toward today's app.

## The system board

`SYS-marca` now documents the chosen direction (owner, 2026-12-18), with no new visual decisions:

- The intro says the owner chose the Alternativa pulida: Plomo cálido text and one accent, Rosa profundo.
- The swatch roles:
  - Plomo cálido: titles, text and the field outline.
  - Palo de rosa: a Brand Book colour not used in the apps.
  - Rosa empolvado: the main card and quick links, flat; its very soft tint `#EFE1DD` for initials and icon circles.
  - Rosa profundo: the only accent, for the button, what is selected, tags, counts and links.
  - Arena cálida and Marfil: unchanged.
- The card «Alternativa pulida» shows:
  - the Rosa profundo solid button, the outlined «Reservar» and a Rosa profundo link;
  - the soft «GT», the Rosa profundo «Todas» and «1 lugar», the «Cadillac» chip;
  - a field with a Plomo outline;
  - the flat Rosa empolvado main card and one quick-link box.
- The board is 1400 × 1380 px.

## Canvas

- Each screen has three columns: **Antes | Alternativa | Alternativa pulida**.
- «Tu diseño» leaves the canvas and the export. Its `despues-…` boards remain in git history only.
