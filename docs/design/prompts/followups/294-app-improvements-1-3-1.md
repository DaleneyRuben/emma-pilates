# Follow-up — App improvements for 1.3.1 (owner's TestFlight 1.3.0 walk, 2026-11-28)

Targets: Client `design/v3/cliente/` C02b, C04c, C10b, C13b, C17 and new boards C04r, C10w–C10z, C13b2, C17e.

Read with booking ADR-0006 (weekly cap) and follow-ups 196 (classes left this week), 246 (why Reservar is off), 263/264 (one evaluation entry) and 291 (one left margin, C10b receipt row).

---

Written and applied on 2026-11-28 on one Claude Design canvas, built from the `design/v3` boards so every piece matches the Rosa Emma system. The owner approved every board below; the boards are the reference, this file records the decisions behind them.

## 1 · Classes of the week used up — C04r (new)

On a capped Plan, once the Client has booked every class of the class's Monday–Sunday week (`classesLeftThisWeek` is 0) and she has no extra class left, the class detail stops offering the booking:

- The footer keeps the single notice «Ya usaste tus clases de esta semana.» (today the `weekly_cap_reached` alert of C04k).
- «Reservar esta clase» is the off button (the same as C04j).
- Under it, «Podrás reservar de nuevo desde el lun 23 nov.»: the Monday after the class's week, in the list date format (`formatListDate`).
- The «Te quedan 0 clases esta semana» box under the facts is gone; so is «Usarás 1 de tus N clases.».

With an extra class left the server still books (`weeklyCapBlocks` only blocks when `extraClasses` is 0), so the button stays on as today. In 1.3.0 `hasAllowance` in `session-detail-screen.tsx` ignores `classesLeftThisWeek`, which is why the button stayed on.

## 2 · Without a plan: browse everything, stop at booking — C02b, C04c, C13b (redrawn), C13b2 (new)

The owner chose to drop the lock (option B):

- **C02b Inicio:** «Reservar una clase» («Mira los horarios») and «Evaluación nutricional» («Agenda tu cita») are ordinary white rows with a chevron, no lock and no «Necesitas un plan activo». The «Comprar un plan» card stays. The lock for a payment in review or rejected (C02c, C02d) does not change.
- **Reservar (C03):** unchanged. Without a plan there is no weekly cap, so no week notice; no banner. «Reservar una clase» opens it, and a class opens C04c.
- **C04c class detail:** schedule and facts as always. The footer is «Necesitas un plan activo» (lock icon, `titulo-fila`) and the primary «Ver planes», replacing the off «Reservar esta clase» with «Necesitas un plan para reservar.» and «Comprar un plan».
- **C13b evaluation:** the real days and times, as C13. On top, in place of «Tu primera evaluación del trimestre es gratis.», a compact card: «Necesitas un plan activo», «Con el plan trimestral, la primera evaluación del trimestre es gratis.» and «Ver planes».
- **C13b2:** tapping a time opens a sheet (like C13w/C13x) with the same notice, «Ver planes» and «Volver»; it never books.

## 3 · Invoice data saved once — C17 (redrawn), C17e (new), C10b (redrawn), C10w–C10z (new)

Problem: «¿Necesitas factura?» started closed on every payment and closed meant no invoice, so a resent receipt after a rejection lost the invoice. Now the Client saves her data once and payments use it.

- **C17 Mis facturas:** a first card «Datos de facturación» with the name and NIT («Guzman · NIT 78228282»), «Factura en cada pago» and «Editar»; the list moves under the section title «Tus facturas». Not a new Perfil row.
- **C17e:** «Editar» opens a sheet «Datos de facturación»: «NIT o CI», «Nombre o razón social», the switch «Pedir factura en cada pago», «Guardar» and «Volver».
- **C10b payment with saved data (setting on):** the receipt row is unchanged; under it one row «Factura» with «NIT 78228282 · Guzman» and a switch, on. Tapping the text opens **C10y**, the same sheet prefilled with «Guardar para próximos pagos» and «Usar en este pago».
- **C10w:** turning the switch off skips the invoice for this payment only: «Sin factura en este pago». The saved data stay.
- **C10x without saved data:** the same row, switch off. Turning it on opens **C10z**, the empty sheet with «Guardar para próximos pagos» on and «Usar en este pago».
- After a rejection, «Subir otro comprobante» comes back with the same choice (invoice on or off, same data).
- With «Pedir factura en cada pago» off, the payment shows the saved data with the switch off (C10w's look without «Sin factura en este pago»), one tap from on. Not drawn.

C10 (the full payment screen) and C10c (the inline form left incomplete) still show the old «¿Necesitas factura?» section; read C10b–C10z instead. Mis facturas without saved data (C17b) is not drawn here.

## Boards

New: C04r, C10w, C10x, C10y, C10z, C13b2, C17e. Redrawn: C02b, C04c, C10b, C13b, C17. All are indexed in `design/v3/cliente/canvas.json` under «Mejoras 1.3.1». Every new or redrawn board follows the one 16 px left margin (follow-up 291).
