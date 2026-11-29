# Follow-up — App redesign, batch 4b: Mi plan, freezing and invoices on the client phone

Targets: Client phone `design/client/phone/`: every board whose name starts with `C12` or `C17` (19 existing boards redrawn, 48 new ones added). The exact list with titles is in `docs/design/redesign-coverage/client-phone.md`, batch 4. It also re-exports two corrections to boards already exported:

- **Cancellation window.** The boards of follow-ups [296](./296-app-redesign-system-and-reference-boards.md), [298](./298-app-redesign-client-booking.md) and [299](./299-app-redesign-client-plans-payment.md) used 24 h as the sample cancellation window. The studio's window is 2 h 30 (standing invariant, follow-up [30](./30-invariants-checklist.md)). Every derived text is recomputed with the code's own helpers (`formatCancellationWindow`, the deadline formatter): «Cancela sin costo hasta 2 h 30 antes», «faltan menos de 2 h 30», and every «Cancelas gratis hasta…» is the class start minus 2 h 30. Where a board's state depends on being inside the window, the sample class time moved so the state still holds. The two real «24 horas» texts of the email links are unchanged.
- **Independent review of 299.** `C11c3` loses a spinner the code does not have; `C10q2` draws the QR error as the code does; the ready receipt shows a photo placeholder; the QR save failure is plain text; the receipt and «Factura» rows share one card; `C09p` shows «Hoy» selected; `C08r2` no longer links to a discounted detail.

Written on 2026-11-29. Second half of batch 4 of the redesign the owner approved as «option 3». It draws the 48 states of `docs/design/missing-boards-2026-11.md`, section «Planes, pago, Mi plan, congelar y facturas», rows 34–81.

## What changes

1. **Mi plan.** The plan as the main card with the ring that says its total; the details; «Renovar mi plan» as the screen's solid button with the code's renewal note; the freeze card in every state (in review, approved, frozen now, not approved, withdrawn); guest pass; expired; no plan; loading and error.
2. **Congelar plan.** A month calendar with the days she cannot pick struck through and the chosen range marked; the summary of days and the new end date; the reason; every refusal and block of the code; ONE solid button «Enviar solicitud». Withdrawing a request is a sheet with «Retirar solicitud» in Destructivo.
3. **Mis facturas and Factura.** The billing data card with «Editar» and its sheet; invoices as rows with date and amount first and the state as a label; the invoice detail with its facts and the PDF as a neutral A4 placeholder; the full-screen PDF viewer.

## Decisions taken while drawing

Listed in `docs/design/redesign-coverage.md` under «Decisiones del lote 4».

## Unchanged

Every other board; the system.
