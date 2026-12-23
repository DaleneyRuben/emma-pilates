# Follow-up 344: both apps in the Brand Book, on a sample of ten screens

Targets: the design system of both apps (`design/system/tokens.json` «rediseno», `packages/mobile-core/src/ui/tokens.ts` and `fonts.ts` once approved), shown on a sample in a new folder `design/system/marca-344/`. The sample is client `C01h`, `01T`, `C02`, `02T`, `02T (Tablet Android)`, `C03`, `03T`, `03T Horizontal`, `C04`, `04T`, `C18`, `18T` and staff `E-A14`, `E-A14T`, `E-I01`, `E-I01T`, `E-H12`, `E-H12T`, `E-H12T2`, `E-C01`, `E-C01T`, `E-F01`, `E-F01T`.

Written 2026-12-18. On 2026-12-18 the owner chose to align both apps, «Emma Pilates» and «Emma Pilates Staff», with the official Brand Book (`Brand Book Emma Pilates.pdf`, 2026-12-17). The public website ([ADR-0115](../../../adr/0115-host-the-studio-website-on-its-own-cloudflare-pages-project.md)) and the store graphics (342i, 342p, 343) already use it. She asked for the efficient path: a small sample, one approval, and then one change to the shared tokens that reaches every screen of both apps. No code is written until she approves these boards.

## What changes: the system

The layout, the components, the copy and the 36 rules of the redesign stay as they are. Only the colours and the type change, in the tokens.

**Colours** (Brand Book p.28). The Rosa Emma scale maps to the Brand Book palette, tone by tone:

| Role | Rosa Emma today | Brand Book |
| --- | --- | --- |
| The ground of every screen | rosa 50 `#FEF6F2`, crema `#F9F4F2` | Marfil `#FAF7F2` |
| The ground's soft blobs | Rubor `#E7CCBF`, both corners | Rosa empolvado `#DABDB8` top right, Arena cálida `#D8C9BB` bottom left |
| Header band, colour blocks, rules | rosa 200 `#E7CCBF` | Rosa empolvado `#DABDB8` |
| Class-type colour, soft fills | rosa 300 `#DAB9AB` | Arena cálida `#D8C9BB` |
| Medium blocks with large text, details | rosa 500 `#B78380` | Palo de rosa `#B68382` |
| Hairlines and card borders | rosa 100 `#F9E7DF` | `#EFE1DD`, 35 % Rosa empolvado on Marfil |
| Outlines of fields and outlined chips | rosa 400 `#CDA697` | `#C8A09D`, half Palo de rosa and half Rosa empolvado |
| Cards, sheets, the tab bar | `#FFFBFB` | `#FFFDFA`, the warm white above Marfil |
| Actions that end something | Destructivo `#A04640` | unchanged |

**Ink.** The ink is the colour of titles, text, the solid button, the selected chip, tab and day, and the shadows. It is the one open decision, drawn as two variants:

- **A · Plomo cálido `#4A4A4A`**, the Brand Book's colour for titles and text. A grey main card would leave the screen black and white, which the owner rejected before. So in A the main card (`tarjeta-principal`) becomes the screen's large colour block: a soft gradient from Rosa empolvado to Arena cálida, with Plomo text (5.0:1 and 5.5:1). The solid button in Plomo is the one dark block. Screens with no main card, such as Perfil and Clientas, would still read grey, so A also puts brand colour on the small solid circles: initials discs in Rosa empolvado with Plomo letters, row icon discs in Rosa empolvado, the plan ring's arc in Palo de rosa, and the active tab's disc in Palo de rosa with a white icon (3.2:1, enough for a mark that is not text). Shadows are Plomo-based.
- **B · Rosa profundo `#93615D`**, the ink the apps use today. It is not in the Brand Book. The main card stays Rosa profundo with white text, as today, and everything else takes the Brand Book palette above.

Both variants keep brand colour in large surfaces: the ground blobs, the header band and the main card. None of it is a stripe.

**Type** (Brand Book p.29, with the fonts its PDF embeds; see 342f on Belleza):

| Style | Today | Brand Book |
| --- | --- | --- |
| `titulo-pagina`, `cifra-grande`, `hora-grande` (Lora 30, 34, 48) | Lora Medium | Oranienbaum, 12 % larger (34, 38, 54), the display face the owner chose for the store (342f T2) |
| `titulo-seccion`, `titulo-bloque`, `titulo-lista`, `cifra` and the other Lora sizes | Lora Medium | Crimson Pro SemiBold, 2 px larger, because its letters run smaller than Lora's |
| Every Work Sans style | Work Sans 400 / 500 / 600 / 700 | Fira Sans 400 / 500 / 500 / 600 |

Alex Brush is reserved for featured phrases. None of the sample screens has one, so it does not appear. The logo stays the official one.

## The sample

Five screens per app, each on every board it has: the phone, the iPad portrait, and the iPad landscape or Android tablet where that board exists (`grep` of `design/` on 2026-12-18).

| App | Screen | Boards |
| --- | --- | --- |
| Emma Pilates | Iniciar sesión | `C01h`, `01T` |
| Emma Pilates | Inicio | `C02`, `02T`, `02T (Tablet Android)` |
| Emma Pilates | Reservar | `C03`, `03T`, `03T Horizontal` |
| Emma Pilates | Detalle de clase | `C04`, `04T` |
| Emma Pilates | Perfil | `C18`, `18T` |
| Emma Pilates Staff | Iniciar sesión | `E-A14`, `E-A14T` |
| Emma Pilates Staff | Mi agenda | `E-I01`, `E-I01T` |
| Emma Pilates Staff | Detalle de clase | `E-H12`, `E-H12T`, `E-H12T2` (Android) |
| Emma Pilates Staff | Clientas | `E-C01`, `E-C01T` |
| Emma Pilates Staff | Perfil | `E-F01`, `E-F01T` |

The staff class detail is `E-H12` (the class opened from Horario), because it has an Android tablet board. The trainer's attendance list, `E-I06`, has none.

## How it is shown

A Claude Design canvas, «Seguimiento 344 · las apps con el Brand Book», built by `docs/design/redesign/kit/marca.cjs` from the approved boards, unchanged:

- One system board, `SYS-marca`: the palette with each colour's role, A and B side by side (a button, an outlined button and the main card in each), and the type scale.
- One row per screen. Each board of the screen appears three times, side by side: **Antes** (the board as approved today), **A** and **B**. Each is drawn inside a phone or tablet frame.
- The board is clickable. The switch above each device opens the same screen in the other two looks. Inside the screen, the tab bar and the links open the other sample screens in the same look. Links to screens outside the sample do nothing.

## Unchanged

- Every board in `design/client/`, `design/staff/` and `design/web/`.
- `Sistema Rosa Emma.html`, the `SYS-rediseno-*` pages and `tokens.json`.
- The admin web, which keeps Rosa Emma.
- The illustrations, the logo, layout, spacing, radii, copy, and the standing invariants.

Once the owner picks A or B and approves, the Implementation session changes the tokens and fonts in `packages/mobile-core` (shipped as an OTA). Redrawing every other board in the chosen look is a later follow-up.
