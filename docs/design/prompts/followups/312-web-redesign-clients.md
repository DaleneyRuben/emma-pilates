# Follow-up — Web redesign, batch 13: Clientas

Targets: Admin web `design/web/`: every `RW-clientas*` board, redrawn in option 3 at laptop size with a phone twin (`…-cel`), and new boards for every Clientas state of `docs/design/missing-boards-2026-11.md` (W-A-79 to W-A-105, W-A-127) and `docs/design/web-inventory-2026-12.md` (W-G-21 to W-G-30). The phone twins replace `RW-clientas-420`, `RW-clientas-ficha-420`, `RW-clientas-contactar-420`, `RW-clientas-congelamientos-420` and `RW-clientas-congelamientos-pendiente-420`. `RW-clientas-cortesia` and the three `RW-clientas-acceso-prueba*` boards are deleted: the code removed the courtesy class and the tester access on 2026-11-27. The exact list is in `docs/design/redesign-coverage/web.md`.

Written on 2026-12-02 (numbered before 313–315, drawn after them), with the same kit and the owner's decisions of 2026-12-02.

## What changes

1. **Todas**: three counts, the search, the filters and the clients as rows (day-to-day page, owner's decision 3); the client's file opens beside the list and on its own screen on the phone. «Fundadoras» shows the founders line; «Cuenta cerrada» lists the former clients who still get promotions, with «Dejar de enviar» in Destructivo.
2. **The file**: the client's name and state label, then Resumen · Reservas · Pagos · Evaluaciones. Resumen keeps the plan ring («le quedan 5 de 8»), the next class, contact, referrals, «¿Cómo nos conociste?» with «Corregir», and the actions from the code: «Devolver una clase», «Editar perfil», and «Cerrar cuenta» in Destructivo. The approved proposal showed «Reservar una clase» and «Registrar pago»; the file has no such actions in the code, so they are gone (rule 36). Pending activation, bounced e-mail, disabled and expired accounts each have their state.
3. **Coordinator**: the file without «Pagos», without «¿Cómo nos conociste?» and without actions; «Fundadoras» without the founders line.
4. **Para contactar**: rows with the reason, the start date, «Abrir WhatsApp» and «Contactada» (cards with the buttons below on the phone).
5. **Congelamientos**: requests as rows with the review beside them («Aprobar» solid, «Rechazar» in Destructivo with its confirmation), decided ones with Aprobada, Rechazada (with the reason sent) or Retirada.

## Unchanged

Every other web board; the apps; the system.
