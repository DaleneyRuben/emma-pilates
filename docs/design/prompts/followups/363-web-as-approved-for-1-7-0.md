# Follow-up 363: the web as approved for 1.7.0

Targets: 146 boards in `design/web/` drawn again, 58 new ones, and 12 retired.

- **Revisar pago.** Every `RW-pagos-revisar*`, and `RW-pagos-confirmar`, `-comprobante`, `-rechazar`, `-rechazar-error`, `-rechazar-largo` with their `-cel`. New: todavia-sin-comprobante, foto-acostada, foto-cuadrada, textos-largos (each with `-cel`), letra-grande-cel, tableta, tableta-parada.
- **Horario.** Every laptop board that shows the week, alone or behind a panel or a window. New: `RW-horario-tableta`, and `RW-horario-casos` with one class in each of its states.
- **Cancelar una clase and terminar una serie.** `RW-horario-cancelar`, `-cancelar-con-reservas`, `-terminar` and their `-cel`. New: una-reserva, una-reserva-y-espera, sin-espera, sin-reglas, en-curso, nombre-largo, terminar-sin-fecha, terminar-nombre-largo (each with `-cel`), and cancelar-con-reservas with large text and on both tablets.
- **Informes, Dinero and Meta del mes.** Every `RW-informes*` but the twelve below and the simulator. New: mes-pasado, detalle, muchos-planes, casi-lleno, descartar-error, dinero-detalle, finanzas-cumplida, finanzas-sin-gastos, finanzas-detalle (each with `-cel`), and the three screens on both tablets.
- **Caja.** `RW-caja`, `RW-caja-cel`. New: both tablets.
- **Factura.** `RW-pagos-factura-subir-cel`.
- **Retired:** `RW-informes-informe-cargando`, `-informe-error`, `-coordinadora-sin-informe`, `-dinero-sin-presupuesto`, `-finanzas-presupuesto`, `-finanzas-presupuesto-error` and their `-cel`. They drew the budget and the «Informe del mes», and the approved report has neither.

`-tableta` is a tablet lying, 1194 wide; `-tableta-parada` is a tablet upright, 834 wide.

**The discrepancy.** On 2026-12-24 the owner approved these screens for 1.7.0 and asked for `design/` to follow them. The boards still showed the earlier screens. The approved drawings settle every measure.

- **Revisar pago** put a small receipt under the data, so comparing it with the amount took scrolling. The receipt stands at the left, large, beside «Monto a verificar» and the data; a magnifier opens it whole. The panel is titled with the clienta's name. The drawing and the sentence about uploading the invoice go.
- **The week** showed the class and hid who teaches it. Each class shows its hour, its type and the trainer's name, and its colour is its type: Reformer, Mat or Barre, with a legend. With a panel open the columns are narrow, so only the first name shows, with an initial when two share it. The phone keeps its list.
- **Cancelling** asked in one paragraph. The window shows the day large, the class, the hour and the trainer, and one row for each consequence. It sits in the middle from 1024 wide and comes up from the bottom under that.
- **Informes** spoke the accountant's language. It speaks plainly: «De cada 10 lugares, 7 se reservaron», «Entró», «Salió», «Quedó», «Te falta cobrar». The accountant's words live in «Ver detalle para mi contador», closed on opening. Recommendations are one for each trainer. Meta del mes keeps three figures. With a single month there is no chart. A branch keeps «Sueldos y QR: solo en «Todas las sucursales».» The coordinadora sees no money, as today.
- **Caja** says what happened with each difference, and «Sin explicar» when nobody has said.
- **`RW-pagos-factura-subir-cel`** told a phone «Arrastra aquí la factura o elige un archivo». It says «Elige un archivo».

## What stays untouched

The simulator, the nutrition week, the phone's schedule list, and every other board. Every rule, figure and permission stays as it is.
