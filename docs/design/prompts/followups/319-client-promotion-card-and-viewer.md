# Follow-up — Client app: the promotion card spans the column, shows it can be tapped, and opens the image full screen

Targets: client phone `design/client/phone/C02p-inicio-con-promociones`; two new client phone boards, `C02v-promocion-pantalla-completa` and `C02v2-promocion-con-zoom`; the system board `SYS-rediseno-2-componentes` (block «Promociones»).

Written on 2026-12-04. The owner approved it on the proposal canvas «Propuesta · promociones en Inicio» (combination M1 + T2). It replaces part of the owner's decision 5 of 2026-12-01 («tira compacta, la siguiente asomando, sin puntos, la promoción no se toca»): from here on, read decision 5 as below. «No “Ver más”» still holds.

## Why

The promotion artwork is a poster with small print. In the 72 px thumbnail the client cannot read it, and the card could not be opened. The card was also 306 px wide so the next one could peek, which left a gap on the right whenever there was a single promotion and made it narrower than every other card on Inicio.

## What changes

1. **The card spans the column.** It keeps today's compact shape: the 72 px thumbnail (radius 14), «Promoción · 1 de 3» as `etiqueta`, the headline as `titulo-lista` and the description as `secundario`, padding 10. Its width is the column's, like the plan card's. Nothing peeks: the strip moves one whole card at a time.
2. **Dots under the card.** When there is more than one promotion, a row of dots sits centred 8 px under the card: the current one is a 16 × 6 pill in rosa 600, the others 6 × 6 in rosa 200, 6 px apart. A single promotion shows no dots and its eyebrow reads «Promoción» alone (no «1 de 1»).
3. **The card shows it can be tapped.** A 30 px disc in rosa 100 sits 10 px in from the card's top-right corner (never on the image), with the expand mark (two diagonal arrows, 15 px, rosa 600, stroke 1.8). When Inicio opens, the disc grows to 1.25 and back twice (1.4 s each, after 0.6 s), then stays still; with Reduce Motion it does not move. The copy keeps 44 px clear on the right for it. No chevron: in a strip it reads as «next».
4. **A tap opens the image full screen** (`C02v`): the near-black ground (`#1E1716`), the image across the whole width at its 16:9 ratio, centred, the headline under it in Lora 24 and the description in Work Sans 15 at 85 % white. «1 de 3» top-left, the «Cerrar» × disc (44 px, white at 14 %) top-right. A swipe sideways moves to the next promotion, a swipe down closes. No hint text.
5. **Zoom** (`C02v2`): a pinch or a double tap enlarges the image so the small print reads; a double tap goes back. While zoomed the headline and description hide.

## Unchanged

Every other board, and on `C02p` everything but the strip: the header, the compact next class, the button, the plan card and the shortcuts. The loading card `C02p2` already spans the column. The tablet keeps its boards: the same card is used there, capped at 720 px.
