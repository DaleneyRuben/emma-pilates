# Follow-up 362: the payment, the email, the friend's code and Inicio in a pause

Targets: 76 boards in `design/client/phone/` and 28 in `design/client/tablet/`.

- Drawn again: C10 to C10z2 (but C10l and C10l2), C11, C11n, C01c, C01c3 to C01c7, C01o, C01x, C01b to C01b9, C01b11, C02w, 10T, 11T, 01Tc, 01Tb, 01Tb2 (upright, lying and Android) and 02Tr.
- New: C10h, C10h2, C10r2 to C10r6, C10s to C10s4, C11p, C11p2, C01c8, C01c9, C01b5c and C02w2 to C02w5; upright, lying and Android, 10Tb, 10Tr, 01Tb3 and 02Tr2; and 10T, 11T, 01Tc and 02Tr lying and Android.

**The owner approved these screens on 2026-12-24.** Two scripts in `docs/design/redesign/kit/` draw the boards, with no canvas, and hold every measure: `pago-en-capas.cjs` and `correo-codigo-y-pausa.cjs`; `pantallas.cjs` is what they share. The friend on her mat is the app's own `friend-whole.png`.

- **Pago (13C).** The amount on the ground, then three layers: the QR, the receipt and the foot. One solid button is the next step: **Guardar QR**, **Elegir comprobante**, **Enviar comprobante**. The phone remembers, for each purchase, that the QR was saved. «Regulariza tu pago» is the same screen without «Factura» and «Elegir otro plan». On a tablet on its side the layers are on the right.
- **Revisa tu correo (14B).** The email comes out of its envelope with the real one's words. One button, **No me llegó**, holds the resend, the correction and the cancellation. A bounced email closes the envelope: «El correo no llegó».
- **The friend's code (12A).** «¿Tienes un código de referido?» goes. The field opens under «Recomendación de una amiga» or «Una instructora».
- **Inicio in a pause (19A).** «Reservar una clase» shows only when some day can be booked, and opens Reservar on the first one. A class booked before the pause is a quiet row.
- **Tu pago está en revisión.** The title centred, the friend on her whole mat, the Plan, the amount and **Listo**.

A board taller than its phone shows the whole screen, which scrolls. C01c2, C01m to C01m4, C02g, and C10l and C10l2 (loading, and no open purchase) do not change.
