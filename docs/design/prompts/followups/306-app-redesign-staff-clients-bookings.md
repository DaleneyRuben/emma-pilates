# Follow-up — App redesign, batch 8: staff clients, bookings, payments, «Para contactar» and «Horario» on the phone

Targets: Staff phone `design/staff/phone/`: every board whose name starts with `E-C`, `E-R`, `E-P`, `E-K` or `E-H` except the approved references `E-C02`, `E-C04`, `E-C08`, `E-R01`, `E-P02`, `E-K01` and `E-H01` (43 existing boards redrawn, 61 new ones added). It also re-exports the reference boards `E-D01`, `E-D02a` and `E-D09` (phone) and `E-D01T`, `E-D02aT` and `E-D09T` (tablet) with sample data that agrees with the plan catalogue. The exact list with titles is in `docs/design/redesign-coverage/staff-phone.md`, batch 8.

Written on 2026-12-01. Batch 8 of the redesign the owner approved as «option 3». It draws every state of `docs/design/missing-boards-2026-11.md`, section «Clientas, reservas, cobros, Para contactar y Horario» (EP-B-1 to EP-B-60).

## What changes

1. **Clients.** Search before, during and after with its error; the new-client form with every field error, the referral code, the request limit, the save error and the «se registró sola» case with its link; the client's file for every plan state (frozen, no plan, expired, payment in review), the pending account with its menu, link and email change, and the coordinator's file with WhatsApp, call and «Último contacto».
2. **Bookings.** «Reservar una clase» by day, type and other date; empty days; the class detail with every refusal; the client's upcoming and past bookings with cancel and leave-the-waitlist; rescheduling, including the day with no other class.
3. **Payments.** «Elige un plan» from the catalogue; cash and QR payments with invoice, renewal, receipt upload and every error; the outcome pages.
4. **«Para contactar» and «Horario».** The contact list and its sheet with every reason; the schedule by role, cancelled days, empty days; equipment faults open, resolved and empty.
5. **Sample data that agrees.** The three QR payments to confirm come from the plan catalogue (Mariana Peña, Paquete de 8 clases, Bs 476; Sofía Guzmán, Trimestral 36 clases, Bs 1.862; Fabiola Torrez, Paquete de 12 clases, Bs 697; Bs 3.035 in total), so the administrator's references are re-exported; Saturday's classes agree with batch 7; first plans are drawn only for clients with no booking today.

## Decisions taken while drawing

Listed in `docs/design/redesign-coverage.md` under «Decisiones del lote 8».

## Unchanged

Every other staff board; the client app; the system.
