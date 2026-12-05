# Follow-up — An observed payment puts the Plan on hold; a voided sale says so

Targets:

- `design/client/phone/`: new `C19j-notificaciones-pago-observado`, `C02n-inicio-plan-en-pausa`, `C12s-mi-plan-en-pausa`, `C10r-regulariza-tu-pago`, `C02n2-inicio-regularizacion-en-revision`, `C04p-detalle-plan-en-pausa`, `C19k-notificaciones-compra-anulada` and `C12t-mi-plan-anulada`, with their `canvas.json` entries.
- `design/staff/phone/`: new `E-D06c`, `E-D06d`, `E-D02d`, `E-D02e` and `E-D06e`, with their `canvas.json` entries.

Written on 2026-12-04. The owner approved the proposal canvas «Propuesta · pago observado y venta anulada» and the rules behind it on 2026-12-04 (PR 442, item 14). The domain is in [booking ADR-0015](../../../../booking/docs/adr/0015-observe-a-confirmed-transfer-and-hold-its-subscription.md) and the **Observation** entry of `booking/CONTEXT.md`; «en pausa» is the words the apps use for it.

## The change

The thirteen approved boards are added unchanged, under the repository's names:

| Approved board | New board | Title in `canvas.json` |
|---|---|---|
| `C1-aviso-pago-observado` | `C19j-notificaciones-pago-observado` | C19j · Notificaciones · no pudimos confirmar tu pago |
| `C2-inicio-plan-en-pausa` | `C02n-inicio-plan-en-pausa` | C02n · Inicio · plan en pausa |
| `C3-mi-plan-en-pausa` | `C12s-mi-plan-en-pausa` | C12s · Mi plan · en pausa, los días siguen corriendo |
| `C-regulariza-tu-pago` | `C10r-regulariza-tu-pago` | C10r · Regulariza tu pago · mismo monto, QR y comprobante |
| `C5-inicio-regularizacion-en-revision` | `C02n2-inicio-regularizacion-en-revision` | C02n2 · Inicio · regularización en revisión, sigue en pausa |
| `C6-detalle-clase-en-pausa` | `C04p-detalle-plan-en-pausa` | C04p · Detalle · plan en pausa, no puede reservar |
| `C7-aviso-compra-anulada` | `C19k-notificaciones-compra-anulada` | C19k · Notificaciones · anulamos tu compra (sin el motivo) |
| `C8-mi-plan-anulada` | `C12t-mi-plan-anulada` | C12t · Mi plan · compra anulada, con la fecha |
| `S1-observar-pago` | `E-D06c` | D06c · Revisar pago · confirmado, «Observar pago» |
| `S2-observar-motivo` | `E-D06d` | D06d · Revisar pago · observar, el motivo que la clienta verá |
| `S3-revisados-observado-y-anulada` | `E-D02d` | D02d · Pagos · Revisados, un pago observado y uno anulado |
| `S4-por-revisar-regularizacion` | `E-D02e` | D02e · Pagos · por revisar, con una regularización |
| `S5-comprobante-anulado` | `E-D06e` | D06e · Revisar pago · anulado, quién aprobó, quién anuló y por qué |

Each new board goes in a new row at the foot of its folder's canvas, in the order of the table.

## What the boards say

- An Administrator observes a confirmed Plan transfer whose money did not arrive, with a reason of up to 300 characters the Client reads as written (S1, S2). The sale keeps counting as revenue until it is voided.
- While it is observed, the Plan is on hold: the days keep running, her booked classes stay, and she cannot book, join a waitlist, reschedule or ask for a Freeze (C2, C3, C6). Buying a new Plan stays open.
- She sends a new receipt for the same amount on the same Payment (C10r). It waits in «Por revisar» tagged «Regularización» (S4) while Inicio says it is in review (C5). Approving it lifts the hold; rejecting it keeps the hold and she may send another.
- A voided sale tells her without the reason, with «consúltanos en recepción» (C7), and Mi plan says «Anulada» with the date (C8). Staff see who approved, who voided and why (S3, S5).

## Unchanged

Every existing board. The older boards these states grow from (`C02`, `C04`, `C10`, `C12`, `C19`, `E-D02a`, `E-D02b`, `E-D06`, `E-D06b`) keep their current content.

## Notes for the apps

- The apps keep the tags «En pausa», «Regularización» and «Anulada» on a white ground with the rosa 200 rule, where the boards fill them with rosa 100: small text never sits on rosa 100 (follow-up 285, enforced by the apps' type-scale check).
- The staff app's «Revisar pago» keeps the rows follow-up 329 added (who approved, who voided) on the confirmed and voided reviews.
- Tablet boards for these states are not part of this follow-up.
