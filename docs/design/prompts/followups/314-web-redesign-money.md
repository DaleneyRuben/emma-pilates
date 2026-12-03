# Follow-up — Web redesign, batch 15: Dinero (Pagos, Caja, Sueldos, Gastos)

Targets: Admin web `design/web/`: every `RW-pagos*`, `RW-caja*`, `RW-sueldos*` and `RW-gastos*` board, redrawn in option 3 at laptop size with a phone twin (`…-cel`), and new boards for every Dinero state of `docs/design/missing-boards-2026-11.md` (W-B-1 to W-B-66) and `docs/design/web-inventory-2026-12.md` (W-G-38 to W-G-52). The phone twins replace the old 420 px boards of these pages, which are deleted. `RW-sueldos` and `RW-sueldos-420` (Sueldos · Por aprobar) are deleted without a replacement: the code no longer has that view (it is «Personal» since 2026-11-28). The three `RW-personal-sueldo*` boards belong to Estudio · Personal and move to batch 16. The exact list is in `docs/design/redesign-coverage/web.md`.

Written on 2026-12-02, after [313](./313-web-redesign-promotions-comments.md), with the same kit and the owner's decisions of 2026-12-02.

## What changes

1. **Owner's decision 3.** «Por revisar» is a list of rows with the review beside it. The payment history («Todos» and the other filters), Caja, Sueldos · Personal, Sueldos · Pagados and Gastos are sortable tables on the laptop (the sorted column shows its arrow) and rows on the phone. When a detail opens beside a table (an invoice, paying a person) the table turns into rows, so the list and its detail sit side by side (rules 31–32).
2. **Review a payment**: the main card with the amount to verify, the receipt, the invoice data, «Confirmar pago» solid and «Rechazar» in Destructivo; the receipt viewer is centred on the laptop and full screen with a top bar on the phone.
3. **Invoices** open beside the history: the payment, the invoice data, the uploaded file (download, replace, remove in Destructivo) or the drop zone.
4. **Sueldos · Personal**: the month's three totals, the table of what each person is owed with the state and the payment QR, and «Pagar» opening a panel with the lines, the compact QR card (with «Avisar que el QR tiene un problema»), amount, date and the required receipt. **Otro período**: one card per statement with its lines and «Aprobar», approval as a dialog with the QR and the receipt. **Pagados**: the register as a table, «Registrar pago» as a side panel.
5. **Gastos**: the month's table with the month's total and its categories beside it; new, edit, delete and categories as side panels and dialogs.
6. One solid button per screen: header buttons turn to outline while their form is open (owner's rule of 2026-12-02).

## Known code bug drawn as it is

«Editar categorías» with a name over 60 characters shows zod's English message (`RW-gastos-categoria-larga`, W-G-52).

## Unchanged

Every other web board; the apps; the system.
