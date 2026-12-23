# Follow-up 348: the 15-day pause also moves the next plan

Targets: 15 new boards in `design/client/`, `design/staff/` and `design/web/`; four boards retired; «próximo plan» in every board that said «plan siguiente».

Written 2026-12-22, for release 1.7.0. **The owner approved all of it on 2026-12-22 («Sí, apruebo»), with two changes of words: rules 9 and 10. Not built yet.**

## The rule

1. **(owner)** The next plan moves by the paused days, as with the health pause (347, rules 7, 32 and 33). It keeps its own length. Example: the pause is Dec 7 to 13, seven days. The plan ends on Mar 3 instead of Feb 24, and the next one starts on Mar 4 instead of Feb 25.
2. **(owner)** The next plan no longer limits the pause. With or without one she has up to 15 days, inside her current plan. It also works when the next plan starts the day after this one ends.
3. **(approved)** The row is «Tu próximo plan empieza el …» for her and «Su próximo plan empieza el …» for the team, with «Antes, el …» below. While the request is in review, Mi plan says «empezaría». There is no row without a next plan.
4. **(approved)** A gap between the two plans stays the same size. Example: the plan ends on Nov 28 and the next starts on Dec 7. With a pause of two days they are Nov 30 and Dec 9.
5. **(approved)** A next plan with its payment in review moves too, and the row shows. The notice «ya está pagado» of Mi plan still needs a confirmed payment.

6. **(owner)** The review counts and lists every booking the approval cancels: the ones inside the pause, and the ones made with the next plan before its new start. The row is «Se cancela 1 reserva» with the day, the time and «vuelve a su plan». It also shows without a next plan (E-D09e), and never when nothing is cancelled. Example with a next plan (E-D09d): the pause is Nov 30 to Dec 5, six days. The plan ends on Dec 20 instead of Dec 14, the next one starts on Dec 21 instead of Dec 15, and the class of Wed Dec 16 at 18:00 is cancelled.
7. **(owner)** The notice she gets then says: «Del 30 nov al 5 dic: tu plan ahora vence el 20 dic. Se canceló 1 reserva y la clase volvió a tu plan.» With nothing cancelled it stays as today, as in C19.
8. **(owner)** With several: «Se cancelan 2 reservas», one line each with its day and time; and «Se cancelaron 2 reservas y las clases volvieron a tu plan.» in the notice.
9. **(owner)** One word for it, «próximo plan», in both apps and the web. Nothing says «plan siguiente» or «siguiente plan». Only those words change; board file names keep the old ones.
10. **(owner)** In «Pausar plan», only when she has a next plan, the note reads «Tus reservas de esos días se cancelan y vuelven a tu plan. También las de tu próximo plan, si caen antes de su nueva fecha.» (C12i10, 12Ti2). Without one it stays as today.

## Where it shows

| Moment | Phone | Tablet | Web, with its `-cel` |
|---|---|---|---|
| Before she sends it, under the new end | `C12i10-pausar-plan-con-proximo-plan` | `12Ti2-pausar-plan-con-proximo-plan` | |
| Mi plan, in review | `C12c4-mi-plan-pausa-en-revision-con-proximo-plan` | the same block in the right column of 12Tx | |
| Mi plan, approved; also while it runs, under «Ahora vence el» (C12e) | `C12d3-mi-plan-pausa-aprobada-con-proximo-plan` | `12Tx-mi-plan-pausa-aprobada-con-proximo-plan` | |
| Mi plan, the next plan starts the day after | `C12h3-mi-plan-se-puede-pausar-con-proximo-plan` | the same row in 12T | |
| Whoever decides it, between the new end and the reason: the next plan, then the cancelled booking | `E-D09d` | `E-D09dT-revisar-pausa-con-proximo-plan` | `RW-clientas-revisar-pausa-proximo-plan` |
| Whoever decides it, no next plan and two bookings inside the pause | `E-D09e` | the same row | the same row |
| Her notice when a booking was cancelled | `C19s-notificaciones-pausa-aprobada-con-reserva-cancelada` | `19Ts-notificaciones-pausa-aprobada-con-reserva-cancelada` | |
| Decided, with nothing cancelled | `E-D10c` | `E-D10cT-pausa-aprobada-con-proximo-plan` | no detail there; the client's file already has both dates |

The rows are the ones each app already has: the notice of C12n for the client, E-C19a for the team, `-revisar-plan-siguiente` on the web. Landscape and Android tablets only get wider.

## What goes away

**Retired boards**: `C12h` and `C12j3` and `12Tj3` (blocked by the next plan), `C12i4` (fewer days). `kit/salud/index.cjs` leaves them out. The other reasons that block a pause stay: `C12h2`, `C12i8`, `C12j`, `C12j2`, `C12j4` and `12Tj`, `12Tj2`.

**Same boards, still right for a client with no next plan and nothing cancelled**: `C12i`, `12Ti`, `C12c`, `C12d`, `C12e`, `C12z`, `12Tw`, `E-D09`, `E-D09T`, `E-D10`, `E-D09bT`, `RW-clientas-revisar-congelamiento`, `C19` and `19T`.

**Code**: both sentences of `subscription/freeze-window.ts` about the next plan go away with the cap. The cap is also in the backend, in `payments/freeze.ts`, `freeze-window.ts` and `freeze-approval.ts`. The list of files that say «plan siguiente» is in the session notes, `pausa-textos.md`: ten texts in nine files, and none in the server.

**Documents that change with the code**: `docs/decisiones-emma-pilates.md` («Una renovación ya comprada limita el congelamiento»), `docs/implementation/BACKLOG.md` (BKM-012), `docs/testing-guide.md` and `docs/guia-de-recorrido.md` (the cap, and every «plan siguiente»), and booking ADR-0010.
