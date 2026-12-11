# Follow-up — Redesign round 2 of both apps: usability rework, approved in three rounds

Targets:

- `design/staff/phone/`: 435 boards updated in place, 52 new, four retired: `E-S05c`, `E-S05d`, `E-S05e`, `E-S05f`, with their `canvas.json` entries.
- `design/staff/tablet/`: 65 boards updated in place, 67 new, with their `canvas.json` entries.
- `design/client/phone/`: 375 boards updated in place, 0 new, with their `canvas.json` entries.
- `design/client/tablet/`: 52 boards updated in place, 0 new, with their `canvas.json` entries.

Written on 2026-12-10. The owner reviewed the redesign rework of both apps on three canvases («Rediseño ronda 2 · Equipo · teléfono», «· Equipo · tablet», «· Clientas · teléfono + tablet») and a phone review, in three rounds (2, 2b and 3), and approved it on 2026-12-10. The boards were composed with a generator from the boards in `design/` (owner rule: phone and tablet together), so the export copies them unchanged.

## What the owner decided

- One fact once per screen: a value shown in the hero or a tag is not repeated in a row below.
- No loose lines: a helper sentence outside a card is removed; when it explained a disabled button, the button label says it («Guardar a las 11:00», «Falta el comprobante», «Lista de espera cerrada»).
- Errors are red: field errors, form errors and error notices in Destructivo `#A04640` (AA: 5.9 on white, 5.7 on cream).
- One solid button per screen; a «Reintentar» inside an error notice is an outline button.
- Staff capacity: always «N/8 reservas», plus «quedan k lugares» or «queda 1 lugar» only when 3 or fewer are left, and «Llena» when full.
- Coordinator contacts are logged by hand: after WhatsApp or Llamar a banner «¿Anotar el contacto con Carla?» with «Anotar» opens the sheet «Anotar contacto» (what happened, optional note, «Guardar»); the client file's «Contactos» card has one action and the last contact opens the history.
- «¿Te equivocaste?» is a row inside the sale summary (option A of P06), on every payment-registered screen.
- Cash close keeps two variants; `E-S05c` to `E-S05f` are retired.
- Section headers with a right-side action centre the title and the action.
- Round 3: a connection error after cancelling a class sits in a red notice; removing the profile photo shows only a spinner over it; «El plan de Valeria queda en pausa.» moves into the «El dinero no llegó» sheet; a pending sale carries the tag «Por confirmar»; the waitlist shows the tag «En lista de espera» and «Salir de la lista de espera», or the disabled «Lista de espera cerrada».

Everything else on these boards stays as it was.

## New boards

### `design/staff/phone/`

| Board | Title in `canvas.json` |
|---|---|
| `E-C15` | C15 · Ficha · ventas con «Avisar a administración» (y «Avisaste… el 3 nov») |
| `E-C16` | C16 · Ficha · historial de contactos de la clienta (resultado, nota y quién lo anotó) |
| `E-D01f` | D01f · Inicio · caja cerrada con diferencia en una sucursal |
| `E-D09b4` | D09b4 · Revisar congelamiento · ya fue rechazado |
| `E-D36f` | D36f · QR de cobro del personal · guardado en Fotos |
| `E-D39` | D39 · Confirmar pago de Fabiola · se abrió sola tras confirmar el de Sofía («3 de 3») |
| `E-D39a` | D39a · Pagos · fin de la fila: «Todo al día ✓» y vuelve a Inicio (también desde una notificación) |
| `E-D40` | D40 · Pago confirmado · Sofía pidió factura: «Subir factura ahora» o «Después» |
| `E-D41` | D41 · Asistencia por revisar · clases (desde Inicio o una notificación) |
| `E-D41a` | D41a · Asistencia por revisar · «¿Vino alguien?» Sí (completa) / No (mitad) |
| `E-D42` | D42 · Venta por QR de la administradora · «Confirma el pago para que Fabiola pueda reservar» |
| `E-D43` | D43 · Aviso de venta con error · vendedora, venta y motivo (anular en la web) |
| `E-D44` | D44 · Pedido de días bloqueados (nutricionista) · evaluaciones afectadas, «Aprobar» / «Rechazar» |
| `E-D44a` | D44a · Rechazar el pedido de días bloqueados · motivo para la nutricionista |
| `E-H12` | H12 · Clase (asistente) · quién viene, «Llegó», lista de espera, «Agregar una clienta» |
| `E-H12a` | H12a · Clase · dos marcadas «Llegó» (se puede deshacer) |
| `E-H12b` | H12b · Clase · «Agregar una clienta», buscar |
| `E-H12c` | H12c · Clase · confirmar «Reservar a Lucía» (después: aviso «Reserva confirmada») |
| `E-H12d` | H12d · Clase llena · «Anotar en lista de espera» |
| `E-H13` | H13 · Clase · administradora y coordinadora: quién viene («Llegó» lo marca recepción), agregar, cancelar |
| `E-H14` | H14 · Horario · «Clases · Evaluaciones» en Evaluaciones (citas del día) |
| `E-H15` | H15 · Evaluación pagada · detalle con vencimiento del plan y «Liberar horario» (no se cancela) |
| `E-H15a` | H15a · ¿Liberar este horario? · evaluación pagada (su pago sigue vigente) |
| `E-H15b` | H15b · Evaluación incluida en el plan · detalle con «Cancelar evaluación» |
| `E-H15c` | H15c · ¿Cancelar esta evaluación? · incluida en el plan |
| `E-I10e` | I10e · Reportar una falla · abierta desde Perfil (sin clase) |
| `E-I13b` | I13b · Reportar una falla · enviado desde Perfil |
| `E-I14` | I14 · Mi agenda · asistencia pendiente (la clase terminó y falta guardar) |
| `E-I15` | I15 · Aviso push 30 min después de terminar · «Falta tomar asistencia» |
| `E-I15a` | I15a · Notificaciones · «Falta tomar asistencia» arriba |
| `E-I16` | I16 · Tomar asistencia · dos llegaron a recepción (ya marcadas «Vino»), «Marcar a todas: vino» |
| `E-I17` | I17 · Reportar una falla desde Perfil · ¿en qué sucursal? |
| `E-K06` | K06 · Inicio coordinadora · «Para contactar» (6, las 3 primeras, «Ver todas»), mosaicos y «Facturas por subir» |
| `E-K06a` | K06a · Inicio coordinadora · todo al día |
| `E-K07` | K07 · Anotar contacto · resultado y nota opcional, «Guardar» |
| `E-K07a` | K07a · Anotar contacto · no se pudo guardar |
| `E-K08` | K08 · Para contactar · al volver de WhatsApp: «¿Anotar el contacto con Carla?» (se va solo si no lo tocas) |
| `E-M12` | M12 · Tu pago de noviembre · líneas nuevas: falta tomar asistencia (Bs 0), en revisión, nadie vino (50 %), canceladas por pocas reservas (Bs 0) |
| `E-M12a` | M12a · Clases de noviembre por día · «Falta tomar asistencia» (abre Tomar asistencia), «En revisión», «Nadie vino · 50 %», cancelada Bs 0 |
| `E-M12b` | M12b · Mis pagos · nutricionista · «Tu pago de noviembre» · mes cerrado, administración lo revisa desde el 3 dic |
| `E-N11` | N11 · Bloquear días · sin evaluaciones, se bloquean al instante |
| `E-N11a` | N11a · Bloquear días · hay evaluaciones: pedido a administración |
| `E-N11b` | N11b · Mi disponibilidad · pedido enviado, esperando aprobación |
| `E-N11c` | N11c · Mi disponibilidad · días bloqueados al instante (aviso) |
| `E-N11d` | N11d · Mi disponibilidad · pedido rechazado con motivo |
| `E-N12` | N12 · Mi agenda · evaluación marcada «No vino» |
| `E-P08` | P08 · Pago registrado · «¿Te equivocaste?» avisar a administración |
| `E-P08a` | P08a · Pago registrado · ya avisaste a administración |
| `E-P09` | P09 · Registrar pago (coordinadora) · efectivo: elige la sucursal; solo ve el precio del plan |
| `E-P09a` | P09a · Registrar pago (coordinadora) · QR con comprobante, pendiente para administración |
| `E-P09b` | P09b · Pago registrado (coordinadora) · «Reservar clase para Valentina», «Volver a la ficha», «Avisar a administración» |
| `E-R13` | R13 · Reservas · cancelar tarde (faltan menos de 2 h 30): se descuenta la clase |

### `design/staff/tablet/`

| Board | Title in `canvas.json` |
|---|---|
| `E-C15T-ficha-ventas` | C15T · Buscar clienta con la ficha al lado · ventas con «Avisar a administración» |
| `E-C16T-historial-de-contactos` | C16T · Ficha · historial de contactos |
| `E-D01fT-inicio-caja-con-diferencia` | D01fT · Inicio · caja cerrada con diferencia en una sucursal |
| `E-D05T-rechazar-pago` | D05T · Confirmar pago · rechazar con motivos rápidos |
| `E-D06T-pago-confirmado` | D06T · Pago de Valeria · confirmado (solo lectura), anular en la web |
| `E-D09b4T-congelamiento-rechazado` | D09b4T · Revisar congelamiento · ya fue rechazado |
| `E-D09bT-congelamiento-decidido` | D09bT · Revisar congelamiento · ya fue aprobado |
| `E-D27T-factura-del-pago` | D27T · Factura del pago · PDF elegido, primera página como foto |
| `E-D29T-factura-visor` | D29T · Factura del pago · visor del PDF a pantalla completa |
| `E-D36fT-qr-guardado-en-fotos` | D36fT · QR de cobro del personal · guardado en Fotos |
| `E-D39T-confirmar-siguiente-pago` | D39T · Confirmar pago · el siguiente se abre solo («3 de 3») |
| `E-D39aT-todo-al-dia` | D39aT · Pagos · fin de la fila «Todo al día ✓» |
| `E-D40T-pago-confirmado-pidio-factura` | D40T · Pago confirmado · Sofía pidió factura |
| `E-D41T-asistencia-por-revisar` | D41T · Asistencia por revisar · clases |
| `E-D41aT-vino-alguien` | D41aT · Asistencia por revisar · «¿Vino alguien?» |
| `E-D42T-venta-qr-confirmar-ahora` | D42T · Venta por QR · «Confirmar ahora» |
| `E-D43T-venta-con-error` | D43T · Aviso de venta con error |
| `E-D44T-pedido-dias-bloqueados` | D44T · Pedido de días bloqueados · Aprobar / Rechazar |
| `E-D44aT-rechazar-dias-bloqueados` | D44aT · Rechazar el pedido de días bloqueados |
| `E-F07T-notificaciones-administradora` | F07T · Notificaciones (administradora) · por revisar |
| `E-H12T-clase` | H12T · Horario con la clase al lado · quién viene, «Llegó» (18:00 Mat Pilates) |
| `E-H12T2-clase-android` | H12T2 · Horario con la clase al lado · tablet Android (barra de Android) |
| `E-H12aT-clase-llegaron` | H12aT · Clase · dos marcadas «Llegó» |
| `E-H12bT-agregar-una-clienta` | H12bT · Clase · «Agregar una clienta», buscar |
| `E-H12cT-reservar-a-lucia` | H12cT · Clase · confirmar «Reservar a Lucía» |
| `E-H12dT-anotar-en-lista-de-espera` | H12dT · Clase llena · «Anotar en lista de espera» |
| `E-H13T-clase-administradora` | H13T · Clase · quién viene, agregar una clienta, cancelar esta clase |
| `E-H14T-horario-evaluaciones` | H14T · Horario · Evaluaciones |
| `E-H15T-evaluacion-pagada` | H15T · Evaluación pagada · «Liberar horario» |
| `E-H15aT-liberar-horario` | H15aT · ¿Liberar este horario? |
| `E-H15bT-evaluacion-incluida` | H15bT · Evaluación incluida · «Cancelar evaluación» |
| `E-H15cT-cancelar-evaluacion` | H15cT · ¿Cancelar esta evaluación? · incluida |
| `E-I07T-tomar-asistencia-antes` | I07T · Tomar asistencia · antes de empezar, marcas guardadas |
| `E-I10eT-reportar-desde-perfil` | I10eT · Reportar una falla · abierta desde Perfil |
| `E-I12T-reportar-sin-equipos` | I12T · Reportar una falla · sucursal sin equipos, con «Volver» |
| `E-I14T-mi-agenda-asistencia-pendiente` | I14T · Mi agenda · asistencia pendiente |
| `E-I14aT-mi-agenda-pendiente-de-ayer` | I14aT · Mi agenda · «Pendiente de ayer» |
| `E-I15T-aviso-falta-asistencia` | I15T · Aviso push en tablet · «Falta tomar asistencia» |
| `E-I15aT-notificaciones-falta-asistencia` | I15aT · Notificaciones · «Falta tomar asistencia» |
| `E-I16T-tomar-asistencia-con-recepcion` | I16T · Tomar asistencia · marcadas por recepción |
| `E-I16aT-tomar-asistencia-todas-marcadas` | I16aT · Tomar asistencia · todas marcadas |
| `E-I17T-reportar-elegir-sucursal` | I17T · Reportar una falla desde Perfil · ¿en qué sucursal? |
| `E-K02T-para-contactar-hoja` | K02T · Para contactar · hoja con «Llamar» y «Anotar contacto» |
| `E-K06T-inicio-coordinadora` | K06T · Inicio coordinadora · «Para contactar» y mosaicos |
| `E-K06aT-inicio-coordinadora-al-dia` | K06aT · Inicio coordinadora · todo al día |
| `E-K07T-anotar-contacto` | K07T · Anotar contacto · resultado y nota opcional, «Guardar» |
| `E-K07aT-anotar-contacto-error` | K07aT · Anotar contacto · no se pudo guardar |
| `E-K08T-anotar-al-volver` | K08T · Para contactar · al volver de WhatsApp: «¿Anotar el contacto con Carla?» (se va solo si no lo tocas) |
| `E-M12T-tu-pago-lineas-nuevas` | M12T · Tu pago de noviembre · líneas nuevas |
| `E-M12aT-clases-por-dia-marcas` | M12aT · Clases de noviembre por día · marcas nuevas |
| `E-M12bT-mis-pagos-nutricionista-en-revision` | M12bT · Mis pagos · nutricionista · mes en revisión |
| `E-N01aT-mi-agenda-en-curso` | N01aT · Mi agenda · cita en curso con «Vino / No vino» |
| `E-N11T-bloquear-dias` | N11T · Bloquear días · formulario al lado de la lista |
| `E-N11aT-bloquear-con-evaluaciones` | N11aT · Bloquear días · hay evaluaciones: pedido a administración |
| `E-N11bT-pedido-enviado` | N11bT · Mi disponibilidad · pedido enviado, esperando aprobación |
| `E-N11cT-dias-bloqueados` | N11cT · Mi disponibilidad · días bloqueados al instante (aviso) |
| `E-N11dT-pedido-rechazado` | N11dT · Mi disponibilidad · pedido rechazado con motivo |
| `E-N12T-mi-agenda-no-vino` | N12T · Mi agenda · evaluación marcada «No vino» |
| `E-P07T-comprobante-enviado` | P07T · Comprobante enviado · QR (podrá reservar cuando administración confirme) |
| `E-P08T-avisar-a-administracion` | P08T · Pago registrado · avisar a administración |
| `E-P08aT-avisaste-a-administracion` | P08aT · Pago registrado · ya avisaste a administración |
| `E-P09T-registrar-pago-coordinadora` | P09T · Registrar pago (coordinadora) · efectivo |
| `E-P09aT-registrar-pago-qr-coordinadora` | P09aT · Registrar pago (coordinadora) · QR |
| `E-P09bT-pago-registrado-coordinadora` | P09bT · Pago registrado (coordinadora) |
| `E-R08T-cancelar-reserva` | R08T · Reservas · ¿cancelar esta reserva? (vuelve a su plan) |
| `E-R13T-cancelar-tarde` | R13T · Reservas · cancelar tarde: se descuenta la clase |
| `E-S07T-caja-cerrada` | S07T · Caja · cerrada (Esperado · Contaste · Faltan) |
