# Follow-up 348: the 15-day pause also moves the next plan

Targets: 14 new boards in `design/client/`, `design/staff/` and `design/web/`. No approved board changes.

Written 2026-12-22, for release 1.7.0. The rule is the owner's decision of 2026-12-22, relayed by the orchestrator. **The boards and the texts are NOT approved yet, except the notice of rule 7. Do not build from them.**

## The rule

1. **(owner)** The next plan moves by the paused days, as with the health pause (347, rules 7, 32 and 33). It keeps its own length. Example: the pause is Dec 7 to 13, seven days. The plan ends on Mar 3 instead of Feb 24, and the next one starts on Mar 4 instead of Feb 25.
2. **(owner)** The next plan no longer limits the pause. With or without one she has up to 15 days, inside her current plan. It also works when the next plan starts the day after this one ends.
3. **(proposed)** The row is «Tu próximo plan empieza el …» for her and «Su próximo plan empieza el …» for the team, with «Antes, el …» below. While the request is in review, Mi plan says «empezaría». There is no row without a next plan.
4. **(proposed)** A gap between the two plans stays the same size. Example: the plan ends on Nov 28 and the next starts on Dec 7. With a pause of two days they are Nov 30 and Dec 9.
5. **(proposed)** A next plan with its payment in review moves too, and the row shows. The notice «ya está pagado» of Mi plan still needs a confirmed payment.

6. **(owner)** Bookings already made with the next plan before its new start are cancelled and returned. Whoever decides the pause sees them before approving, in the row «Se cancela 1 reserva» with the day, the time and «vuelve a su plan». There is no row when there is none. Example: the pause is Nov 30 to Dec 5, six days. The plan ends on Dec 20 instead of Dec 14, the next one starts on Dec 21 instead of Dec 15, and the class of Wed Dec 16 at 18:00 is cancelled.
7. **(owner, approved)** The notice she gets then says: «Del 30 nov al 5 dic: tu plan ahora vence el 20 dic. Se canceló 1 reserva y la clase volvió a tu plan.» With nothing cancelled it stays as today, as in C19.
8. **(proposed)** With several: «Se cancelan 2 reservas», one line each, as in the health pause; and «Se cancelaron 2 reservas y las clases volvieron a tu plan.» in the notice.

## Where it shows

| Moment | Phone | Tablet | Web, with its `-cel` |
|---|---|---|---|
| Before she sends it, under the new end | `C12i10-pausar-plan-con-proximo-plan` | `12Ti2-pausar-plan-con-proximo-plan` | |
| Mi plan, in review | `C12c4-mi-plan-pausa-en-revision-con-proximo-plan` | the same block in the right column of 12Tx | |
| Mi plan, approved; also while it runs, under «Ahora vence el» (C12e) | `C12d3-mi-plan-pausa-aprobada-con-proximo-plan` | `12Tx-mi-plan-pausa-aprobada-con-proximo-plan` | |
| Mi plan, the next plan starts the day after | `C12h3-mi-plan-se-puede-pausar-con-proximo-plan` | the same row in 12T | |
| Whoever decides it, between the new end and the reason: the next plan, then the cancelled booking | `E-D09d` | `E-D09dT-revisar-pausa-con-proximo-plan` | `RW-clientas-revisar-pausa-proximo-plan` |
| Her notice when a booking was cancelled | `C19s-notificaciones-pausa-aprobada-con-reserva-cancelada` | `19Ts-notificaciones-pausa-aprobada-con-reserva-cancelada` | |
| Decided, with nothing cancelled | `E-D10c` | `E-D10cT-pausa-aprobada-con-proximo-plan` | no detail there; the client's file already has both dates |

The rows are the ones each app already has: the notice of C12n for the client, E-C19a for the team, `-revisar-plan-siguiente` on the web. Landscape and Android tablets only get wider.

## What still says the old rule

**Boards that become impossible once this is approved**: `C12i4` (fewer days), `C12j3` and `12Tj3` (blocked), `C12h` («Ya no se puede pausar»). They stay in the folder until then. `C12h2` and `C12j4` are about the end of the plan itself and stay.

**Boards that showed the pause without a next plan**: `C12i`, `12Ti`, `C12c`, `C12d`, `C12e`, `C12z`, `12Tw`, `E-D09`, `E-D09T`, `E-D10`, `E-D09bT` and `RW-clientas-revisar-congelamiento`. They stay right for a client who has none.

**Already right**: `E-C09` and `RW-clientas-ficha-congelado` show both dates moved.

**Texts and code**: in the client app, both «Tu plan siguiente empieza el …» sentences of `subscription/freeze-window.ts` go away. The cap itself is there and in the backend, in `payments/freeze.ts`, `freeze-window.ts` and `freeze-approval.ts`. The staff app and the web have no text about it.

**Documents**: `docs/decisiones-emma-pilates.md` («Una renovación ya comprada limita el congelamiento»), `docs/implementation/BACKLOG.md` (BKM-012), `docs/testing-guide.md` (two steps: «A next plan caps the freeze» and «Congelar plan blocked») and booking ADR-0010. They change with the code.

## To decide

- **Bookings inside the paused days.** They are cancelled today too, and the review does not say so. The row and the notice as drawn count only the ones of the next plan, so a client with one of each would read «1 reserva» when two were cancelled. Counting both would fix it.
- **The sentence of her form** speaks only of the paused days: «Tus reservas de esos días se cancelan y vuelven a tu plan.» She does not read there that a booking of the next plan can be cancelled.
- **One word for it.** Mi plan already says «Tu plan siguiente empieza el …» in its notice, and the new row says «Tu próximo plan». C12c4, C12d3 and 12Tx show both.
