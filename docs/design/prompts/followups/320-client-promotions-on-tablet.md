# Follow-up — Client app: the promotions on a tablet

Targets: three new client tablet boards, `design/client/tablet/02Tp-inicio-con-promociones-android` (Android tablet, portrait), `02Tp2-inicio-con-promociones-ipad-horizontal` (iPad, landscape) and `02Tv-promocion-pantalla-completa-horizontal` (the viewer on an iPad in landscape).

Written on 2026-12-04. The owner approved it on the proposal canvas «Propuesta · promociones en Inicio» (boards TA, TB option A, TV1 and TV2; option B, two promotions side by side, was not chosen). It completes follow-up 319, which drew the phone only and kept the tablet card capped at 720 px: from here on, read 319's last line («capped at 720 px») as below.

## Why

On a tablet the 720 px cap made the promotion card narrower than the cards around it, and in landscape the full-screen image was as wide as the screen, so its bottom and the copy under it fell off the screen.

## Tablet

1. **The card spans the row it sits in**, like every card around it. On the iPad (the paired layout, 820 px and wider) the strip spans the whole content width between the two pairs (`02Tp2`). On the Android tablet in portrait (the single 720 px column) the card is as wide as the plan card (`02Tp`). No 720 px cap for the promotion card.
2. **Nothing peeks.** The gap between two cards in the strip equals the side margin, so the next card starts past the screen's edge at every size.
3. **The full-screen viewer in landscape** (`02Tv`): the image fits the screen height. Its width is the smaller of the screen's width and (screen height − the top row − about 110 px for the headline and the description) × 16/9, centred. The headline and the description sit under it, aligned to the image's left edge and as wide as the image. In portrait the image stays full width, as in `C02v`.
4. Everything else is 319's: the compact card, «Promoción · 1 de 3», the dots, the pulsing expand disc, the swipes, «Cerrar» and the zoom.

## Unchanged

Every existing board, `02T` and `02T Android` included: these three boards are added beside them.
