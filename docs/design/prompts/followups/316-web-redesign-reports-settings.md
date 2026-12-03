# Follow-up — Web redesign, batch 17: Informes and Ajustes

Targets: Admin web `design/web/`: every `RW-informes*` and `RW-ajustes*` board, redrawn in option 3 at laptop size with a phone twin (`…-cel`), and new boards for every Informes and Ajustes state of `docs/design/missing-boards-2026-11.md` (W-B-113 to W-B-152) and `docs/design/web-inventory-2026-12.md` (W-G-61 to W-G-67). The phone twins replace the old 420 px boards of these pages, which are deleted. The exact list is in `docs/design/redesign-coverage/web.md`.

Written on 2026-12-02, after [315](./315-web-redesign-studio.md), with the same kit and the owner's decisions of 2026-12-02.

## What changes

1. **El mes**: the four figures (Ocupación solid), the month's recommendations right after them (Horario, Clientas and Resueltas as chips, each finding a white card with its state label and «Descartar» as a link), Cobrado, Devengado and Diferido, the classes held as bars, and the month report with its actions and the question form. Loading, error, empty and recalculation states for each part. The Coordinator sees the page without money, «Recalcular» or «Descartar», and without the report when the server denies it.
2. **Dinero**: the range picker and the branch filter above «Reporte» and «Finanzas». Reporte shows Entró (solid), Salió and Quedó with what each counts, voided sales, «Mes contra mes», the month-by-month chart, «Gastos por categoría» and «Totales por mes» as sortable tables on the laptop, and the accrued income. Finanzas shows the month's cash result, the break-even and the budget against what was spent, or the empty budget with «Cargar presupuesto de apertura».
3. **Simulador**: the assumptions beside the result and the break-even formula, the projection as a table below; the invalid-number message replaces the result; the Coordinator gets «No tienes permiso para ver esta sección.».
4. **Ajustes**: Tipos de clase, Planes and Sucursales as short catalogs (tables without sorting on the laptop, rows on the phone) with their filter; new and edit in a side panel (its own screen on the phone) that turns the list into rows while it is open, with the header button in outline; archive and hide as dialogs; archived records with only «Guardar». Reglas del estudio as the form «Puedes cambiar» beside «Reglas fijas», with saved, conflict, error and loading states; the Coordinator reads both cards without a form and without amounts. QR del estudio as one card with the QR, the upload button and its date line, with upload, error, test-QR and loading states.
5. Sample figures agree with the rest of the web: 41 active clients, Bs 18.426 collected in November up to Friday 27, Daniela Ortiz's six weekdays and the three clients to contact on Inicio.

## Unchanged

Every other web board; the apps; the system.
