# Follow-up — App redesign, staff reference boards: the main screen of each role and big flow

Targets: Staff phone `design/staff/phone/`: `E-N01`, `E-S01`, `E-C04`, `E-C02`, `E-C08`, `E-R01`, `E-P02`, `E-D09`, `E-S05`, `E-K01`, `E-H01`, `E-M01`, `E-F01`, `E-F06` (14 existing boards redrawn). Staff tablet `design/staff/tablet/`: 13 new boards, one per phone screen above (`E-C02T` shows the search results with the client's file beside them, so it stands for `E-C02` and `E-C08`), and the three reference boards of follow-up [296](./296-app-redesign-system-and-reference-boards.md) `E-D01T`, `E-D02aT` and `E-I01T` re-exported with the staff app's 16 pt side margin (`E-I01T` also with the phone's attendance numbers).

Written on 2026-11-30. Phase 1 of the staff app in the redesign the owner approved as «option 3»: before drawing every state, the main screen of each role and each big flow is drawn as a reference for the owner to approve, as the client app did in follow-up 296. The reference boards of 296 (`E-I01` trainer's agenda, `E-I06` attendance, `E-D01` administrator's «Hoy», `E-D02a` pending payments, `E-A14`/`E-A15` sign-in) stay.

## What changes

1. **Each role's home.** Nutritionist: «Hola, Gabriela» with the next appointment as the main card and «Después». Assistant: «Hoy en Achumani» with the search, the next class and who is coming, «Pendientes» and «Más tarde». Coordinator: «Buscar clienta» (her first tab in the code) with «Nueva clienta» and «Facturas por subir».
2. **Clients.** «Buscar clienta» with results; the client's file with her plan as the main card, «Reservar clase» and «Registrar pago»; «Reservar una clase» for a client with the next class as the main card; «Registrar pago» with the amount to collect as the main card, how she pays, the start day and the invoice switch.
3. **Running the studio.** «Revisar congelamiento» with «Aprobar» and «Rechazar con un motivo» in Destructivo outline; «Cerrar caja» counted with a difference; «Para contactar»; «Horario» with the next class and «Reservar para una clienta» at the end.
4. **The worker's own screens.** «Mis pagos» with the period in progress as the main card and the history; «Perfil» of the trainer; «Notificaciones» with unread notices.
5. **Tab bars follow the code's roles** (`apps/staff-mobile/src/navigation/role-tabs.tsx`): trainer 3 tabs, nutritionist and administrator 4, assistant and coordinator 5.
6. **On a tablet** every screen follows the code's layout at 834 pt: the Clientas split (360 pt list, the file beside it), centred columns of 520, 560 and 640, and stretched screens where the code only stretches the phone layout; 16 pt side margins.

## Decisions taken while drawing

Listed in `docs/design/redesign-coverage.md` under «Decisiones de las referencias del equipo».

## Unchanged

Every other staff board (still in the previous style until its batch); the client app; the system.
