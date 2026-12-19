# Follow-up 344q: every board in the 1.7.0 look

Targets: every board under `design/client/` and `design/staff/` (phone, iPad portrait and landscape, Android tablet), 1418 boards.

Written 2026-12-19, after the owner approved the [344j table](./344j-brand-book-1-7-0-table-of-changes.md) with [344k](./344k-brand-book-open-questions-drawn.md), [344l](./344l-brand-book-rosa-cacao-on-rosa-empolvado.md)–[344n](./344n-brand-book-no-white-on-rose-cards.md), [344o](./344o-brand-book-pieces-the-table-did-not-cover.md) and [344p](./344p-brand-book-summary-card-and-actions-below.md).

## How

The generator draws every board in its approved 1.7.0 look:

```
node docs/design/redesign/kit/marca.cjs --convertir <out>
```

It writes `<out>/design/<app>/<device>/<board>`. The boards are copied back into `design/` unchanged. Because `design/` now holds the 1.7.0 boards, the generator reads the boards as they were before from commit `01c056dc8` (`ANTES` in `marca.cjs`). Behaviour is not touched: one-tap booking, undo, «¡Listo!» and haptics stay deferred.

The checker reads every converted board in a browser:

```
node docs/design/redesign/kit/revisar-1-7-0.cjs <out>/design [report.json]
```

It checks the following:

- fonts, colours and backgrounds against the table;
- no Rosa profundo on plain text;
- cacao on the rose cards, and nothing white on them;
- no shadow except the tab bar's;
- contrast;
- images load;
- no leftover old hex or fonts in the source;
- text that spills out of its box;
- no white card of radius 20 left as a box;
- every main card is flat Rosa empolvado;
- no large Plomo or black surface.

The result is **0 failures on 1418 boards.**

## Fitted within the table

These boards did not come out right from the rules alone. Each was fitted with a rule already in the table, or by layout; no copy changed.

| Boards | What spilled or stayed | Fit |
|---|---|---|
| The staff role and date pill above the greeting («Nutricionista · Viernes 27 de noviembre»), 48 boards | At the eyebrow's 14 px it ran out of its 26 px pill | It is a «Pastilla»: Fira SemiBold 12, as the table says for pills, and stays on one line |
| Staff tab bar with «Disponibilidad», 7 boards | The label is wider than a quarter of the bar | The four columns take their labels' width (each at least 56 px), spread evenly |
| `C19c` notification swiped open | The squeezed title ran under the actions | It ends in an ellipsis, as a swiped row does |
| `02Tp`, `02Tp2` (tablet Inicio with promotions, drawn by hand) | White cards and the old tab bar | Each piece takes its role on `02T`: the next class is the rose main card, the plan the outlined plan card, a quick link the rose access box, an upcoming class a flat row; the tab bar is the table's |
| The staff boards whose whole main card opens the class (`E-S01`, `E-R01`, `E-D12`, `E-H01` families and their tablets), 17 boards | The card is a link, which the rules first missed, so it came out Plomo with white text | It is the main card like any other: flat Rosa empolvado with cacao text; its «3/8 reservas» tag is cacao text and its initials are #EFE1DD |
| Promotions in the swipe row on Inicio (`C02p`, `02Tp`, `02Tp2`) | A white card of radius 20 | Flat with a #DABDB8 line above and below, as the table says for every white card of radius 20 |

## Not converted

The push notification preview (`E-I15`, `E-I15T`) is the phone's own notification, so it stays translucent white.

## Catálogo 1.7.0

`design/system/catalogo-1-7-0/` holds the catalogue. **The owner does not see it until the reviewers have finished.**

- `CAT-elementos` shows 38 elements, each cropped from the converted board it names. Next to each are the rows of the table it shows.
- The script stops unless every one of the table's 65 rows is shown.
- Twelve representative screens sit beside it in their device frames:
  - client phone: C02, C03, C04, C13c, C16;
  - client tablet: iPad 02T, iPad landscape 03T, Android tablet 02T;
  - staff phone: E-I01, E-C01;
  - staff tablet: iPad landscape E-N12T, Android tablet E-S01T2.

To redraw it:

```
node docs/design/redesign/kit/catalogo-1-7-0.cjs <out>
```

## Review

[`docs/design/review-slices-1-7-0.md`](../../review-slices-1-7-0.md) splits the 1418 boards into eight slices, one reviewer each.
