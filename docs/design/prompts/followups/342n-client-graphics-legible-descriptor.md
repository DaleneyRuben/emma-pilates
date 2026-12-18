# Follow-up 342n: two ways to make «PILATES STUDIO» read on the client graphics

Written 2026-12-18. After [342m](./342m-client-feature-graphic-and-header-close-up.md) the owner said «Aún no se lee: pilates studio». The descriptor is too small inside the logo at header sizes.

This follow-up shows two variants, each on both graphics:

| Graphic | Size |
| --- | --- |
| Google Play feature graphic | 1024 × 500 |
| App Store header | 3840 × 1646, drawn at 1920 × 823 |

Each variant also has its App Store and Google Play page mock-ups. Everything else is 342m: the crop, the top shade, and Play as the iPhone close-up.

**Found on the way.** In the colour logo, «PILATES STUDIO» is drawn in the soft brown of the figure's fill, at about half opacity. The line-only Marfil logo of 342l and 342m kept only the strong strokes, so it had lost most of the descriptor. Both variants fix this at the source.

**Brand Book.** It has no stacked version with the descriptor below:

- 6.2 shows the main logo, the lettering and the isotype, all with «PILATES STUDIO» small inside the lettering.
- 6.3 sets the clear space at X, the height of the «m».

| Variant | What it is |
| --- | --- |
| V1 · Descriptor below | The logo without its built-in descriptor (`emma-logo-marfil-lineas-sin-descriptor.png`). «PILATES STUDIO» is set as text centred below the mark: Fira Sans Medium, 0.3 em tracking, Marfil, three times the built-in cap height. With no stacked version to follow, the gap below the mark is a third of the clear-space unit X. A soft warm shade with no edge sits behind the text. |
| V2 · Bigger whole logo | The logo intact, with its descriptor restored to solid Marfil (`emma-logo-marfil-lineas-completo.png`). It is scaled as large as the iPhone band and Play's safe area allow: 560 on the 1920 board, up from 440. A stronger warm shade sits behind the descriptor only. |

**Checks.** Both variants stay inside Play's centred safe area. The comparison crops the logo area of each mock-up at 2 ×.

- **V1:** «PILATES STUDIO» reads clearly in the App Store and Google Play mock-ups.
- **V2:** it reads, but it stays the thinnest part of the logo. Its figure also comes close to the iPhone share button.

**Mock-ups and canvas.** The App Store and Google Play mock-ups use the real client icon, name and subtitle, «Nueva» instead of a rating, and the approved 342i frames 1–3. The boards are on top of the 342c–342n canvas, with 342m below. Nothing under `design/` or `docs/store/` changes until the export is asked for.
