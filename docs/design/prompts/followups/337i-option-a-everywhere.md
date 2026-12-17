# Follow-up 337i: Option A on every blocked state in design/

Written 2026-12-17 for the same canvas as 337–337h. The owner's words: «REVISA TODOS LOS DISEÑOS Y ALINEA CON LO QUE YA DECIDIMOS (OPCIÓN A)».

## The rule (Option A, 337h)

This applies when an action is **blocked for a reason that the person cannot fix on this screen**:

- Say the reason **once**, as a sentence, in **one neutral line** (the ink notice from `C04p`, with the info icon). Include the date when there is one.
- Add **at most one** next-step button, using the outlined button from `C04g`. On web, use the web outlined button.
- **No disabled button** whose label is the reason, or that stands next to the reason.
- **Red stays only for errors that a retry fixes.**

These are **not** blocked states, so leave them as they are:

- A form whose button is off until a field is filled or fixed, e.g. «Adjunta el comprobante», «Falta el comprobante», «Elige un motivo», «Completa el NIT o CI», «Guardar código», «Enviar reporte». This includes field errors such as C12j4 (pick other dates).
- Countdowns and rate limits («Podrás intentarlo en 0:30»): the wait ends by itself.
- Loading and sending states (`…espera`, `…subiendo`, `C04i`).
- Upload errors that a retry fixes (C10e2, C14f2, E-D32k).

## Boards to change (phone/web board, and every twin: tablet, `-cel`, landscape)

| Board | Today | Option A |
|---|---|---|
| Client `C12j-congelar-plan-bloqueado` | rule line + red «Ya pediste un congelamiento para este plan.» + off «Enviar solicitud» | one neutral line «Ya pediste un congelamiento para este plan.» No rule line, no button. |
| Client `C12j2-…-plan-de-menos-de-90-dias` | rule + red «Solo los planes de 90 días se pueden congelar.» + off «Enviar solicitud» | neutral «Solo los planes de 90 días se pueden congelar.» No button. |
| Client `C12j3-…-siguiente-al-dia-siguiente` | rule + red «Tu plan siguiente empieza el dom 29 nov: ya no se puede congelar.» + off button | neutral «Tu plan siguiente empieza el dom 29 nov: ya no se puede congelar.» No button. |
| Staff `E-P02a` | neutral «La clienta tiene un pago en revisión.» + off «Confirmar Bs 697 en efectivo» | the same neutral line, and remove the off button. |
| Staff `E-R05` | off «Reservar para Natalia» + link «Registrar pago» | neutral line with the reason the board's notes give (e.g. «Natalia no tiene clases disponibles.») + outlined «Registrar pago». |
| Web `RW-sueldos-*` (aprobado, aprobar, aprobar-rechazo, aprobar-sin-comprobante, listos, lineas, qr-ampliado, recalculado, recalcular-error, hasta-hoy, and their `-cel`) | neutral «Su bono espera las renovaciones» + off «Se aprueba desde el 8 de diciembre» | one neutral line «Su bono espera las renovaciones: se aprueba desde el 8 de diciembre.» No off button. |
| Web `RW-sueldos-hasta-hoy` (+ `-cel`), first block | neutral «El rango llega hasta el 30 de noviembre.» + off «Se aprueba desde el 1 dic» | neutral «El rango llega hasta el 30 de noviembre: se aprueba desde el 1 de diciembre.» No off button. |
| Web `RW-horario-reservar-confirmar` (+ `-cel`) | red «Carla Mendoza ya usó sus clases de esta semana.» + off «Confirmar la reserva» + link «Elegir otra» | neutral line with the same text + outlined «Elegir otra». No off button. |
| Web `RW-horario-reservar-rechazada` (+ `-cel`) | red «La clase se llenó mientras elegías. Vuelve y agrégala a la lista de espera.» + off + link | neutral line with the same text + outlined «Elegir otra». |
| Web `RW-horario-reservar-rechazada-otra` (+ `-cel`) | red «Carla Mendoza ya tiene otra clase a esa hora.» + off + link | neutral line with the same text + outlined «Elegir otra». |
| Web `RW-clientas-cerrar-cuenta-bloqueada` (+ `-cel`) | red «No se puede cerrar todavía: … Confírmalo o recházalo en Pagos y vuelve a intentarlo.» + link «Ir a Pagos» + off «Cerrar cuenta» + «Volver» | neutral «No se puede cerrar todavía: tiene un pago por QR en revisión.» + outlined «Ir a Pagos» + «Volver» (closes the dialog, as today). No off button. |

Everything else on these boards stays as it is. On web, take the neutral notice and the outlined button from existing `RW-*` boards. Do not bring in client styles.

Update `canvas.json` files and README counts only if boards are added or removed. None should be.

## Owner answers (2026-12-17), these override the table above where they differ

The owner approved all six items. Changes to the table:

- **Web `RW-horario-reservar-*`:** the outlined button reads «Elegir otra clase», not «Elegir otra».
- **Web `RW-horario-reservar-confirmar` (+ `-cel`):** «Carla Mendoza ya usó sus clases de esta semana.» becomes «Carla Mendoza no tiene clases disponibles en su plan.». There have been no weekly limits since 2026-12-05.
- **`E-R05`:** the line is «Natalia no tiene clases disponibles.»
- **New tablet twins**, following the phone and tablet rule. Build each one on the nearest tablet sibling of the same screen, with the same Option A footer as its phone board:
  - client `12Tj`, `12Tj2`, `12Tj3`, on the C12 tablet layout
  - staff `E-P02aT` and `E-R05T`, on the staff tablet layout of the same screen
  - Add them to `canvas.json` next to their siblings and update the README counts.
