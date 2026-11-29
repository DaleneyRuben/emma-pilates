# Follow-up — App redesign, batch 4: plans and payment on the client phone

Targets: Client phone `design/client/phone/`: every board whose name starts with `C08`, `C09`, `C10` or `C11` (22 existing boards redrawn, 36 new ones added). The exact list with titles is in `docs/design/redesign-coverage/client-phone.md`, batch 4. It also re-exports 62 boards of follow-up [298](./298-app-redesign-client-booking.md) that its independent review corrected (`C03f`, `C03g`, `C03p`, `C04g`, `C05c`, `C05c2`, `C05g`, `C05g3`, `C05g5`, `C05j`, `C26b`–`C26e` and the «Después» rows) and adds `C03f2`–`C03f4`, `C04k4b` and `C04p2b`.

Written on 2026-11-29. Fourth batch of the redesign the owner approved as «option 3». It applies the system of follow-up [296](./296-app-redesign-system-and-reference-boards.md) to «Elige tu plan», «Detalle del plan», «Pago» with its sheets and its enlarged QR and receipt, and «Estado del pago», and draws the 33 states of `docs/design/missing-boards-2026-11.md`, section «Planes, pago, Mi plan, congelar y facturas», rows 1–33. Rows 34–81 (Mi plan, Congelar, Facturas) follow in the next batch.

## What changes

1. **Elige tu plan.** Plans as one list, the plan name first and the price on the right with the list price struck through when there is a discount; the renewal plan as the main card; scarcity as the main card because the code gives it the strong tone; loading, empty and error.
2. **Detalle del plan.** The price as the main card, what the plan includes, the start-date tiles, the breakdown, ONE solid button «Pagar Bs …» at the end of the page instead of in a fixed footer (rule 27); every refusal and notice of the code.
3. **Pago.** The exact amount as the main card; the studio QR as a neutral block with «Ampliar» and «Guardar QR»; the receipt control in its four states; the «Factura» switch and the billing-data sheet. The QR is never drawn as a scannable code.
4. **Estado del pago.** In review, confirmed and rejected as outcome pages, with their loading, not-found and error states and the notifications permission sheet.
5. **Stale boards, code wins.** «clases presenciales»; the renewal start dates; «¿Necesitas factura?» replaced by the «Factura» row with a switch; the inline invoice fields that no longer exist became the billing-data sheet.

## Decisions taken while drawing

Listed in `docs/design/redesign-coverage.md` under «Decisiones del lote 4».

## Unchanged

Every other board; the system.
