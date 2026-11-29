# Follow-up — App redesign (option 3): system and reference boards

Targets: `design/system/` (new `SYS-rediseno-1-fundamentos`, `SYS-rediseno-2-componentes`, `SYS-rediseno-3-estados`, `SYS-rediseno-4-reglas`, `ill/`, `ilustraciones-originales/`, `tokens.json`, `revisor/revisar.cjs`, new `revisor/rediseno.cjs`); Client phone `design/client/phone/` C01h, C02, C03, C05, C18 and new C01w, C01w2, C02p; Client tablet `design/client/tablet/` 01T, 02T, 03T, 05T, 18T and a new `canvas.json`; Staff phone `design/staff/phone/` E-A14, E-D01, E-I01, E-I06 and new E-A15, E-D02a; Staff tablet `design/staff/tablet/` E-A14T and new E-D01T, E-D02aT, E-I01T, with a new `canvas.json`.

Written on 2026-11-29. The owner approved «option 3» as the visual direction for redesigning both apps (`propuestas/rediseno-opcion-3/` in the Pilates project folder: the comparison, its PDF, and `investigacion-y-principios.md`, the research and the 36 rules it produced). This follow-up starts that redesign: it adds the system and redraws the screens option 3 already resolved. The remaining boards follow in later follow-ups, one per batch. The admin web is out of scope and keeps the Rosa Emma system as it is.

## What changes

1. **System.** Rosa Emma evolves for the two apps. The five brand colours and their scale stay; rosa profundo `#93615D` stays the darkest tone, with Destructivo `#A04640` as the one exception. New: the ground (rosa 50 with soft Rubor blobs in the corners and a branch top right), the main card (rosa profundo with a soft gradient, white text and a pilates illustration on the right that never crosses the text), the floating tab bar with the active tab in a filled disc, thumbnails per class type, the ring that says the plan's total, and three text styles (`hora-grande` Lora 48, `titulo-lista` Lora 18, `pestana` Work Sans 12/500). Every component is drawn with its variants on `SYS-rediseno-2` and `SYS-rediseno-3`; `tokens.json` gains a `rediseno` key and keeps every existing key for the web.
2. **Rules.** `SYS-rediseno-4-reglas` carries the 36 rules and the nine-question check of `investigacion-y-principios.md`, word for word. From here on every app board is checked against them.
3. **Checkers.** `revisor/rediseno.cjs` measures the rules a machine can measure: AA contrast read from the rendered pixels, small text only on allowed grounds, one solid button per screen, colours inside the palette, minimum text size and touch area, the system header and tab bar, one colour for «selected», and illustrations that do not cross text. `revisar.cjs` learns the three new text styles.
4. **Illustrations.** The designer's 24 SVG files go in `ilustraciones-originales/` as delivered. Only two are vector drawings (the cobra and the plank on the reformer); the other 22 wrap bitmaps at mockup resolution. `ill/` holds the set the boards use, rendered from those files in rosa profundo and in white.
5. **Reference boards.** Inicio (with and without promotions), Reservar, Mis reservas and Perfil of the client app; Mi agenda, Tomar asistencia, the administrator's Hoy and Pagos pendientes of the staff app; their tablet versions in two columns; and the sign-in of both apps with its biometric welcome.

## Copy

The words are those of the code on main (`packages/mobile-core`, `apps/client-mobile`, `apps/staff-mobile`), except where option 3 itself words something differently on a screen it drew. Those differences, and the three ideas the apps do not have today (the «1 lugar» label, the dot under a day with a booking, «Ver más» on a promotion), are listed in `docs/design/redesign-coverage.md` under «Decisiones abiertas» for the owner to decide. They are drawn only on these reference boards.

## Unchanged

Every board not named above, the whole of `design/web/`, `Sistema Rosa Emma.html`, `SYS-un-solo-margen.dc.html`, `revisor/cortes.cjs` and every existing key of `tokens.json`. The standing invariants of follow-up 30 hold; where option 3 conflicts with one of them the conflict is listed as an open decision, not resolved here.
