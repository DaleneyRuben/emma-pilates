# Follow-up — Web redesign, batch 12: Horario

Targets: Admin web `design/web/`: every `RW-horario*` board, redrawn in option 3 at laptop size with a phone twin (`…-cel`), and new boards for every Horario state of `docs/design/missing-boards-2026-11.md` (W-A-44 to W-A-78, W-A-124, W-A-125, W-A-128) and `docs/design/web-inventory-2026-12.md` (W-G-6 to W-G-20). The phone twins replace `RW-horario-420`, `RW-horario-clase-420`, `RW-horario-nutricion-420` and `RW-horario-nutricion-vacia-420`. The exact list is in `docs/design/redesign-coverage/web.md`.

Written on 2026-12-02, after [310](./310-web-redesign-shell-access-home.md), with the same kit and the owner's decisions of 2026-12-02.

## What changes

1. **The week.** The hour is the first thing read on every class, then the type and the free places in words («2 lugares», «Llena», «Llena · 2» with a waiting list). A class with more places than working equipment carries a dot in Destructivo, explained by the line above the week. Cancelled classes keep their slot as a dashed block with the time struck through and the cause («cancelada · mínimo», «cancelada · estudio», «serie en pausa»).
2. **Hours with no class fold** into one strip, «Ver de 11:00 a 18:00 · sin clases esta semana», that opens the full day when tapped (owner's decision 4); the open week has «Plegar las horas sin clases».
3. **The class opens beside the week** (laptop) or on its own screen (phone): when, type, state label, instructor and bookings, the equipment warning, then the tabs Reservas · Editar · Serie semanal. Bookings show each client's class number («12.ª clase · Fundadora») and «Quitar»; the waiting list is numbered. Ending actions (Quitar, Cancelar esta clase, Terminar la serie) are Destructivo; confirmations are dialogs on the laptop and sheets on the phone.
4. **One solid button.** «Nueva clase» is the solid button of the week; while the panel holds a form («Guardar», «Confirmar la reserva») the header button turns to outline.
5. **A new class** opens as a side panel over the week on the laptop and as its own screen on the phone; weekly rows can be added and removed.
6. **The phone** shows the day strip with each day's count and the day's classes as rows; cancelled ones are a single line.
7. **Nutrición** is a list of rows (day-to-day page, owner's decision 3), with the nutritionist filter.

## Unchanged

Every other web board; the apps; the system.
