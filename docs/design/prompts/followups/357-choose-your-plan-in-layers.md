# Follow-up 357: «Elige tu plan» in layers, with a friend in the cobra

Targets:

- Every board of `C08` and `08T`, phone and tablet, is drawn again, `C08m` to `C08m4` and `08Tm` to `08Tm4` («Muy pronto abrimos») too.
- New in `design/client/phone/`: `C08n` (one Plan), `C08n2` and `C08n3` (five, at the top and at the end), `C08n4` (two badges in a row), `C08z` (320 pt), `C08z2` and `C08z3` (large type) and `C08z4` («Muy pronto abrimos» at 320 pt). New in `design/client/tablet/`: `08Tv` (held sideways, and Android), `08Tn` (five Plans, upright and sideways), `08Tx` (loading) and `08Tx3` (failed).
- `design/system/ill/`: new `friend.png`, the friend on the left of `friends.png`, alone (1480 × 910, transparent).

**The owner approved it on 2026-12-24**, on the sheets «plan-final». `docs/design/redesign/kit/elige-tu-plan-capas.cjs` draws the boards, with no canvas. Only the look changes: prices, badges, texts, rules and what opens each thing stay as they were.

## The screen

- The ground is the app's own, with its two blobs and its branch in the same colours (owner, 2026-12-24). It stays still and the rest scrolls over it.
- At the right the friend in the cobra pose over a whole pink circle, clear of the top blob, and «Elige / tu plan» in two lines at the left. The branch is smaller here, to clear her head.
- Under the drawing, over its last points, the offer («Oferta por tiempo limitado · 15 % en tu plan», or the places left), centred with no strip, then Mensual, Bimestral and Trimestral. With no offer the tabs move up.
- Then one layer for each Plan, as wide as the screen, round only on top, over the end of the one before. In it: the badge, «8 clases» and the price on one line, the struck price before it, «Recomendado: 2 por semana» and «Bs 60 por clase» on the next, and an arrow.
- «¿Solo quieres probar?» is always the last layer, in #FAF7F2 that fades from 34 to 74 pt, so that the sand blob shows. With no single class for sale that layer stays empty and closes the pile.
- Everything but the ground scrolls together, the back control too. On a tablet held sideways the drawing and the title stay on the left, and only the panel at the right scrolls.
- Tapped, a layer's words go to 70 % and its arrow moves 4 pt; its colour never fades.

## The colour of each layer

- By its place, over and over: #EFE1DD, #DABDB8, #E4D9CE. The text is #4A4A4A (5:1 at least), on #DABDB8 too, only here.
- A Plan with a badge is #93615D with white text and arrow, and still counts its place.
- If the layer above is already #93615D, the badged Plan keeps the light tone of its place and its badge is #6A4643.

## Measures, from the top of the screen

|                           | 390 × 844     | 375 × 667    | 360 × 800    | 320 × 568    | Tablet upright | Tablet on its side |
| ------------------------- | ------------- | ------------ | ------------ | ------------ | -------------- | ------------------ |
| Back control              | 62            | 22           | 24           | 22           | 34             | 34                 |
| Title, left and top       | 24, 112       | 24, 70       | 24, 74       | 16, 68       | 56, 112        | 56, 108            |
| Title (Oranienbaum)       | 52            | 46           | 50           | 40           | 92             | 80                 |
| Friend, width, left, top  | 372, 18, 120  | 310, 65, 84  | 343, 17, 92  | 256, 64, 80  | 720, 114, 150  | 530, 30, 392       |
| Circle, size, left, top   | 216, 190, 126 | 180, 208, 89 | 199, 176, 97 | 148, 182, 84 | 418, 447, 162  | 307, 275, 400      |
| Branch, width, top, right | 69.4, 34, -12 | 56, 14, -10  | 56, 16, -10  | 47, 14, -8   | 100.8, 30, -18 | 145.6, 39, -26     |
| Offer and tabs, top       | 341           | 267          | 295          | 230          | 579            | 46, in the panel   |
| Side margin               | 24            | 24           | 24           | 16           | 56             | 40, in the panel   |

- Phone: radius 32, each layer over 28 pt of the one before, padding 14 and 42, at least 114 high. Classes Oranienbaum 34 (31 at 320), price Crimson Pro 24, the rest Fira Sans 14. Tablet: 40, 36, 20 and 56, 150; 42, 29 and 16.
- Tablet on its side: the panel starts at 590, with no ground of its own.
- On a phone, «Muy pronto abrimos» has the circle 18 smaller, 18 more to the right and 8 lower.
- Under 375 pt the arrow goes up to the price's line, and «por clase» reaches the margin. At 320 the offer breaks at its dot.
- Large type: the title grows up to 1.1 times, the classes, the price and the tabs up to 1.25. Each line of a Plan takes a row of its own; the arrow stays at the right.

## Its states

- Loading: the drawing and the title, the offer and the tabs in #EFE1DD, and three light layers with bars in #FFFDFA at 62 %. Nothing moves when the Plans arrive.
- Failed: the drawing and the title, and «No pudimos cargar los planes.» as today under them.
- `C08x2`, «Por ahora no hay planes disponibles.», is drawn like the others, but the app never shows it: with no Plan it says «Muy pronto abrimos».
- To renew (`C08r`, `08Tr`) only the back control, «Mi plan», and the open duration change.

## «Muy pronto abrimos»

The same friend and circle, the title in four lines (33 pt; 27 at 320, 62 and 42 on a tablet), «Esto es lo que vas a encontrar:» and the three offers in light layers with no arrow, each with its icon on a white disc. The last layer holds «Avísame cuando empiece la preventa», or «Te avisaremos cuando empiece la preventa.»; on a tablet they are 460 pt wide at most. The sheets «Agrega tu celular» and the notifications offer do not change.
