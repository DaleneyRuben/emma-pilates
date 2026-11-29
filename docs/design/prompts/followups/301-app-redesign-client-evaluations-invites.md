# Follow-up — App redesign, batch 5a: evaluations and «Invita a una amiga» on the client phone

Targets: Client phone `design/client/phone/`: every board whose name starts with `C13`, `C14`, `C15` or `C16` (28 existing boards redrawn, 45 new ones added). The exact list with titles is in `docs/design/redesign-coverage/client-phone.md`, batch 5.

Written on 2026-11-29. First half of batch 5 of the redesign the owner approved as «option 3». It draws the states of `docs/design/missing-boards-2026-11.md`, section «Evaluaciones, Invita a una amiga, Perfil y cuenta», rows 1–35, except rows 7, 29 and 30 (see the coverage doc).

## What changes

1. **Evaluación nutricional.** With nothing booked: the offer line as a notice, the nutritionist, and «Reserva tu evaluación» with the day strip and the slot boxes, the hour first. With an appointment booked: the appointment is the screen's main card, the hour first, its lead «Tu cita · en N días» as a label, the price and payment state on one line, and only the actions the code offers in that payment state («Cambiar fecha», «Sube tu comprobante de transferencia», «Cancelar» as a link). The deadline line under it uses the system notice. «¿Otra evaluación?», the used-month block, several appointments, «Anteriores» with their labels, moving an appointment, the released slot, loading, errors and toasts each get their own board.
2. **Confirma tu cita.** The chosen slot as the main card, the facts card, and for a paid evaluation the two steps (the studio's QR, the receipt) reusing the payment flow's pieces; ONE solid button «Confirmar evaluación» in a white footer panel fixed at the bottom, with its helper line. Each refusal of the backend is its own board. The receipt sheet from the evaluation screen follows the same two steps.
3. **Invita a una amiga.** The code is the main card with the copy button, «Compartir tu código» and «Editar código»; «Cómo funciona»; «Tus invitadas» empty (a client board never shows other clients). The edit-code sheet with its field, the status line under it (a check only for «Disponible»), the 30-day rule, the confirmation sheet, the share sheet, the inactive-code state, loading, error and toasts.

## Decisions taken while drawing

Listed in `docs/design/redesign-coverage.md` under «Decisiones del lote 5».

## Unchanged

Every other board; the system.
