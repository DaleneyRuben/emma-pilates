# Follow-up 360: Inicio without a Plan and «¡Pago confirmado!»

Targets: 40 boards in `design/client/phone/` and 45 in `design/client/tablet/`.

- Drawn again: C02b, C02b2, C02c, C02d, C02d3, C02f, C02f2, C02f3, C02j, C02m, C02m2, C11b, C11b2, 02Tb, 02Tm and 02Tm2 (upright, lying and Android).
- New: C02f4 to C02f11, C02x to C02x5, C02y to C02y7, C11b3 to C11b5, C11y to C11y4; and upright, lying and Android, 02Tc, 02Td, 02Tg, 02Tg2 to 02Tg4, 02Tg7, 02Tx to 02Tx3, 11Tb and 11Tb3, with 02Tb lying and Android.

**The owner approved these screens on 2026-12-24.** `docs/design/redesign/kit/inicio-y-pago.cjs` draws the boards, with no canvas; it holds every measure. The three drawings are the app's own, in `packages/mobile-core/assets/ill/`: `stretch.png`, `welcome.png` and `leg.png`.

- **Inicio without a Plan.** On the app's usual ground: the greeting, the friend stretching over a circle, the words in the middle, one solid button of 54 and «Accesos rápidos» as rows. It serves five cases: nothing bought, payment in review, payment rejected, receipt missing, and the presale. A Plan that starts later uses it too.
- **The guest's Inicio.** The friend close up inside an arch, with no «Accesos rápidos».
- **¡Pago confirmado!** The friend with one leg up over a circle with nine dots, and the Plan and the actions in two layers at the foot.
- **Tablet.** Upright, a centred column of 460. Lying, the drawing on the left and the column beside it.
- **Words.** The Plan and its price share a line. «Te avisaremos» becomes «Te avisaremos cuando empiece la preventa.», in the button's place. «Mi plan» is a link under **Reservar una clase**.

`C11` (payment in review) and `C11c` (rejected) as their own screens, the expired Plan, the active Plan and `C02n` do not change.
