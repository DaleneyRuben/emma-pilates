# Follow-up — App redesign, batch 3: booking on the client phone

Targets: Client phone `design/client/phone/`: every board whose name starts with `C03`, `C04`, `C05` or `C06`, and the new `C26b` to `C26e` (35 existing boards redrawn, 73 new ones added). The exact list with titles is in `docs/design/redesign-coverage/client-phone.md`, batch 3. It also re-exports `C19d`, `C02h4`, `C02l` and `SYS-rediseno-3-estados` with a tighter toast shadow.

Written on 2026-11-29. Third batch of the redesign the owner approved as «option 3». It applies the system of follow-up [296](./296-app-redesign-system-and-reference-boards.md) to Reservar, the class detail, Mis reservas with its history, and Reprogramar, and draws the 68 states of `docs/design/missing-boards-2026-11.md`, section «Reservar, detalle de clase, Mis reservas y Reprogramar».

## What changes

1. **Reservar.** Loading, error, empty day, empty filter, another date, the branch list, the week notice in its six wordings, frozen days. Outside the reference board `C03`, class capacity uses the code's own words («5 de 12», the bold «Quedan 3 lugares» line, «Lleno») and no day carries a dot.
2. **Detalle de clase.** The class is the main card with the hour first; the facts sit in a white card; one solid button at the end. Every state of the foot is drawn: full, waitlist, no plan, payment in review or rejected, frozen day, already booked, another booking at that hour, the week's classes used, each refusal of the server. The tab bar stays, as in the code.
3. **Mis reservas.** Upcoming with the next booking as the main card, waitlist entries, the cancellation window, the confirmation sheets, every toast, and the history with its summary.
4. **Reprogramar** and the four outcomes of the email-change link.
5. **Toast.** Its shadow stays under it, so the row above keeps its contrast (it failed on `C19d` after follow-up 297).

## Decisions taken while drawing

Listed for the owner in `docs/design/redesign-coverage.md`: the class detail has no title once loaded (only the back control, as in the code); `C03a`, `C04a`, `C05a` and `C05g` are split into one board per state; inventory row CP-B-44 (other attendees' initials on the next booking) is not drawn because rule 34 forbids it.

## Unchanged

The reference boards `C03` and `C05`; every board of the other batches; the system pages other than the toast specimen.
