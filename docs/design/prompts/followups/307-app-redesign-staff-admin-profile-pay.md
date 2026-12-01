# Follow-up — App redesign, batch 9: the staff administrator, profile, notifications and pay on the phone

Targets: Staff phone `design/staff/phone/`: every board whose name starts with `E-D`, `E-F` or `E-M` except the approved references `E-D01`, `E-D02a`, `E-D09`, `E-F01`, `E-F06` and `E-M01` (69 existing boards redrawn, 173 new ones added), plus the reference `E-D02a` now covering EP-C-7. The exact list with titles is in `docs/design/redesign-coverage/staff-phone.md`, batch 9.

Written on 2026-12-01. Batch 9 of the redesign the owner approved as «option 3». It draws every state of `docs/design/missing-boards-2026-11.md`, section «Administradora, perfil, notificaciones y pagos» (EP-C-1 to EP-C-171). With it, every board and every inventory state of the staff app on a phone is drawn.

## What changes

1. **The administrator.** «Hoy» in every state, pending payments and their review (confirm, reject with a reason, receipt viewer, every error), freezes and their review and rejection, cancelling a class with its confirmation and outcome, invoices to upload and the invoice of a payment with every upload state, «Ver la app como…» with its strip for each role, staff salaries with paying a salary, its detail and every refusal, the staff payment QR, and the equipment faults by branch.
2. **Every staff member's own screens.** «Perfil» for each role with photo, biometrics and logout; «Notificaciones» with groups, the empty state and the permission notice; change password; «Envíanos tu opinión»; «Tu código de referido» with its edit sheet and every refusal; the administrator's «Comentarios» with tabs, filter and detail.
3. **Pay.** «Mis pagos» for each role, the statement («Liquidación») with its concepts and proportions bar, each concept by day, and «Mi QR de cobro» with every state.
4. **Every state has a board.** Rows that list several texts get one board per text (EP-C-24, 52, 74); where the sample day can't produce a state, that board alone changes its data and says so in its title.

## Decisions taken while drawing

Listed in `docs/design/redesign-coverage.md` under «Decisiones del lote 9».

## Unchanged

Every other staff board; the client app; the system.
