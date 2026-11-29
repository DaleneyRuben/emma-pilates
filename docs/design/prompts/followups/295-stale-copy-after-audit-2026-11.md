# Follow-up — Stale copy found by the 2026-11 design audit

Targets: Client `design/client/phone/` C13c, C13v, C16b, C16f, C25b; Staff `design/staff/phone/` E-D26, E-F01, E-F03, E-F05, E-F23, E-F24, E-F28, E-F29, E-F30, E-M01, E-M03, E-M04, E-I01, E-I02, E-R02 and the title of E-F07 in `design/staff/phone/canvas.json`.

Written on 2026-11-28 after the audit in [`docs/design/audit-2026-11.md`](../../audit-2026-11.md). Each board below shows a text or a state the apps on main no longer show, and every change was already approved by the owner where it was built. This follow-up only brings those words up to date. It takes no visual decision: nothing moves, nothing is restyled, and no board is added.

## Client app

1. **C13c** (Evaluación · pagada sin comprobante). The appointment line reads «Bs 100 · Pago en revisión · llega 10 min antes», not «Bs 100 · Pagada · …». A paid Evaluation says «Pagada» only once the transfer is confirmed, and then there is no receipt left to upload (finding 64, owner 2026-11-15).
2. **C13v** (Evaluación · mover). The note under the times reads «Puedes reprogramarla hasta 3 horas antes.», not «Puedes reservar hasta 3 horas antes.» (owner 2026-10-29).
3. **C16b** and **C16f** (Invita a una amiga). The last line of «Cómo funciona» reads «Puedes invitar a una amiga por mes.», as C16, C16g, C16h and C16s already do since 291.
4. **C25b** (Comentario enviado). The header title reads «Envíanos tu opinión», as 293 set for C25 and C25c–C25e.

## Staff app

5. **A payout QR has no last valid day** (owner 2026-11-28; E-M08–E-M11 were exported that day without it). On the «Tu QR de cobro» row of E-D26, E-F01, E-F03, E-F05, E-F23, E-F24, E-F28, E-F29 and E-F30, and on the «Mi QR de cobro» row of E-M01, E-M03 and E-M04, the value «Vencido» or «Vale hasta el mar 15 dic» goes: a saved QR shows no value, only the label and the chevron.
6. **E-I01** and **E-I02** (Mi agenda). The day heading counts only the classes that run: «Hoy · 3 clases» instead of «Hoy · 3 clases · 1 cancelada», and «Hoy · sin clases» instead of «Hoy · 5 canceladas». The folded line («1 cancelada por mínimo», «5 canceladas por mínimo») stays as drawn (owner 2026-11-28).
7. **E-R02** (Reservar una clase · sin clases de ese tipo). With «Hoy» selected the title reads «Hoy no hay Mat Pilates», not «El viernes no hay Mat Pilates» (walkthrough 6, option A).
8. **E-F07** in `canvas.json`. The title reads «F07 · Notificaciones · por revisar y ya revisados», which is what the board has drawn since 291; the old title «grupo abierto y permiso desactivado» names a state the board no longer shows.

## Unchanged

Every other word, every layout, colour, icon and size on these boards, and every other board. The differences that need a visual decision are listed in the audit for the redesign and are not touched here.
