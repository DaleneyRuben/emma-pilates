# Decisiones de negocio: Emma Pilates

Fecha: 22 de octubre de 2026. Responde al diagnóstico `docs/diagnostico-emma-pilates.md` y a sus 23 preguntas. **Cuando este documento contradiga al prompt original del diagnóstico, manda este documento.**

Puesto al día el 2026-12-24 con las 24 reglas que la dueña confirmó ese día. Las secciones 1 a 12 dicen la regla de hoy; los addenda (desde la 16) cuentan cuándo cambió cada una, y una regla que ya no vale lo dice en su lugar.

Apertura estimada: **diciembre de 2026**. Una sola sucursal.

## 1. Cambios respecto al prompt original

| Tema | Prompt original | Decisión final |
| --- | --- | --- |
| Ventana de cancelación | 12 h | **Se mantiene 2,5 h**, configurable (`StudioSettings`). Dentro de la ventana puede cancelar y se le descuenta la clase, o reprogramar a otra del mismo día (ver 3.1) |
| Mínimo de reservas | 2 los primeros 2 meses, luego 3 | **2 reservas de forma permanente**, configurable desde la web |
| Facturación | Sin definir | **No se emite por SIAT.** Se factura por fuera. El sistema solo guarda los datos (ver 4.5) |
| Nutricionista | Propuesta de ocultarla | **Se mantiene**, con reglas nuevas (sección 6) |
| Coordinadora | Rol solo para nómina, sin acceso | **Rol nuevo con acceso**: operación sí; de dinero, solo las ventas de planes, sin totales (sección 7) |
| Referidos | Crédito de Bs 60 | **Se elimina el crédito en dinero** y se reemplaza por "invita a una amiga" (sección 5.3) |

## 2. Planes y vigencias

### 2.1 Catálogo

Mismo precio para reformer, cadillac y mat.

| Plan | Clases | Vigencia | Precio (Bs) | Recomendado |
| --- | --- | --- | --- | --- |
| Clase suelta | 1 | 30 días | 80 | — |
| 4 clases | 4 | 30 días | 290 | — |
| 8 clases | 8 | 30 días | 590 | — |
| 12 clases | 12 | 30 días | 820 | — |
| Bimestral 16 clases | 16 | 60 días | 1.120 | 3 por semana |
| Bimestral 24 clases | 24 | 60 días | 1.560 | 4 por semana |
| Trimestral 24 clases | 24 | 90 días | 1.590 | 3 por semana |
| Trimestral 36 clases | 36 | 90 días | 2.190 | 4 por semana |

El recomendado es solo un consejo: no hay límite de clases por semana (ver 2.3).

### 2.2 Vigencia y fecha de inicio

- La vigencia se cuenta en **días** (30, 60 o 90) desde la **fecha de inicio que elige la clienta**, no en meses calendario.
- Al comprar, la clienta elige su fecha de inicio: por defecto, el día de hoy; como máximo, **14 días** después de la compra.
- Una vez aprobado el pago, puede reservar clases **a partir de su fecha de inicio**.
- **Renovación anticipada:** la clienta puede comprar su siguiente plan antes de que venza el actual. Si le quedan clases, elige el inicio desde el día siguiente al fin del actual y hasta **28 días** después de ese fin ([ADR-0013](../booking/docs/adr/0013-next-plan-chooses-its-start-within-four-weeks.md)). Si no le quedan clases, puede empezar antes: el plan actual termina el día anterior.
- **Preventa:** antes de la apertura, el plan empieza el día de apertura; quien quiera puede elegir hasta 14 días después ([ADR-0018](../booking/docs/adr/0018-start-presale-plans-on-the-opening-day.md)).

### 2.3 Clases por semana

- **No hay tope semanal**, en ningún plan, desde el 2026-12-05 ([ADR-0016](../booking/docs/adr/0016-no-weekly-cap-and-late-cancellation-deducts.md)). La clienta reserva todas las que tenga en su plan.
- Cada plan puede mostrar una **recomendación** («Recomendado: 4 clases por semana»), que no bloquea nada. Los bimestrales y trimestrales recomiendan 3 o 4 (tabla 2.1).

### 2.4 Pausa del plan (antes «congelamiento»)

Esta es la pausa normal. La pausa por salud es aparte: §22, n.º 28.

- **Solo en planes trimestrales** (y en planes más largos, si se agregan).
- Una vez por plan, hasta 15 días.
- La clienta la solicita desde la app con fechas y motivo; **la administradora o la coordinadora la aprueba** ([ADR-0108](adr/0108-widen-the-coordinator-role.md)).
- No puede empezar en el pasado. Si se aprueba cuando el inicio ya pasó, la aprobación se rechaza y no cancela ni devuelve clases ya dictadas.
- La ventana queda dentro del plan actual. Una renovación ya comprada no la limita: empieza los mismos días más tarde, y las reservas que quedan antes de su nueva fecha se cancelan y se devuelven (decisión de la dueña, 2026-12-22, que reemplaza el límite anterior; [follow-up 348](design/prompts/followups/348-next-plan-moves-with-the-pause.md)).
- La fecha de fin del plan se extiende exactamente los días en pausa. Una segunda aprobación no extiende otra vez.
- Durante la pausa no se puede reservar, ni entrar a la lista de espera, ni ser promovida desde ella, ni reprogramar hacia un día en pausa.
- Las fundadoras no pierden su beneficio por pausar.

### 2.5 Otras reglas

- Planes intransferibles y no reembolsables.
- Las clases que no se usan dentro de la vigencia se pierden al vencer.

## 3. Reservas y clases

### 3.1 Cancelación y lista de espera

- Cancela hasta **2 h 30 antes**: la clase vuelve al plan.
- Dentro de las 2 h 30 también puede cancelar, pero la clase **se descuenta**, igual que si falta ([ADR-0016](../booking/docs/adr/0016-no-weekly-cap-and-late-cancellation-deducts.md)). O reprograma a otra clase del mismo día.
- **Lista de espera:** se puede entrar hasta 2 h 30 antes. La promoción es automática y sigue hasta que empieza la clase.
- Los tiempos salen de `StudioSettings`, no de textos fijos en las apps.

### 3.2 Mínimo de reservas

- Una clase se dicta solo si tiene al menos **2 reservas** (valor configurable desde la web).
- Revisión automática **3 h antes** del inicio (antes de que se cierre la ventana de 2,5 h).
- Si no llega al mínimo: se cancela, se devuelve la clase a cada reservada, se les avisa por push e inbox para que reserven otra, y se registra la causa `minimum_not_met`.
- La instructora recibe **Bs 0** por una clase cancelada, por el mínimo o por otra causa (hasta el 8 de diciembre de 2026 eran Bs 25 por el mínimo; ver la sección 8).
- El chequeo actual de "cero reservas 2 h antes" queda reemplazado por esta regla.

## 4. Cobros, caja y facturación

### 4.1 Pago por QR desde la app

- Funciona como hoy: la clienta paga por QR y sube el comprobante. Tiene **24 h** para enviarlo; después la compra se cierra.
- **Solo la administradora** revisa y aprueba (notificación push al llegar cada comprobante; aprobación desde el celular).
- Mientras el pago está pendiente, ese plan no sirve para reservar; si tiene otro vigente, sigue con ese. La app muestra "Pago en revisión".
- Si se rechaza, la administradora indica un motivo que la clienta ve.

### 4.2 Pago en el estudio

- **Clienta nueva:** la recepcionista crea su perfil (con canal de adquisición y código, si tiene) y registra el pago.
- **Efectivo:** el plan se activa en el momento, desde su fecha de inicio.
- **QR en recepción:** la recepcionista sube el comprobante y el pago queda pendiente de aprobación de la administradora, igual que un QR desde la app.
- Una clienta que ya tiene la app paga por QR desde su app.

### 4.3 Controles

- La recepcionista **no puede borrar ni modificar** una venta. Solo la administradora puede anularla.
- **Cortesías, devolución de clases y ajustes: solo la administradora.**
- Todo queda registrado en auditoría (quién, qué, cuándo, a quién).

### 4.4 Cierre de caja diario

Al final del turno: efectivo esperado según ventas registradas, efectivo contado, diferencia y nota. Historial visible para la administradora.

### 4.5 Datos para la factura

En cada venta: NIT o CI, nombre o razón social, y una marca de "factura emitida" (con quién y cuándo la marcó). La factura se emite fuera del sistema. Permitir filtrar ventas sin factura emitida. Desde el 2026-11-05 (§20, n.º 26) la marca se pone **subiendo la factura emitida** y la clienta la recibe en su app.

## 5. Promociones

### 5.1 Membresía fundadora

- Máximo **40 clientas distintas**.
- **15 % de descuento en cualquier plan**, excepto la clase suelta.
- Una evaluación pagada no es un plan: ni da el lugar ni lo quita (24-12-2026).
- Ligada a la persona, no al plan: si cambia de plan, el descuento sigue.
- Se pierde de forma **automática y definitiva** si pasan más de **7 días** entre el fin de un plan y el inicio del siguiente. **Excepción:** si compró el siguiente antes de que terminara el actual, lo conserva aunque empiece hasta 28 días después ([ADR-0013](../booking/docs/adr/0013-next-plan-chooses-its-start-within-four-weeks.md)).
- **Aviso antes de perderlo** (dueña, 23-12-2026): dos días antes del último día en que puede empezar el próximo plan (fin del plan más 8 días, contando lo que mueven las pausas), a las 09:00: «Guarda tu 15 % de descuento». Una sola vez, y no a quien ya compró, tiene un pago en revisión o una compra abierta, o está en pausa por salud. Mi plan mantiene la fecha después de que el plan termina.
- **El precio sigue la fecha de inicio elegida** (dueña, 23-12-2026): pasado ese día, la app y recepción muestran y cobran el precio completo. La clienta nunca lee «Membresía fundadora».
- No se acumula con la clase de regalo. Sí participa en "invita a una amiga" y en las campañas (17-11-2026: «TODAS las clientas»).
- Guardar el descuento en el pago (`discountCentavos`, `discountReason`).

### 5.2 Clase de regalo para clientas nuevas

+1 clase sumada automáticamente al **primer plan de la vida** de la clienta, de 4 clases o más, al aprobarse el pago. No aplica a fundadoras.

Una **clase suelta** no la da ni la gasta (24-12-2026): quien compra una suelta y después su primer plan recibe el regalo en ese plan. Si ese plan se anula y no usó el regalo, lo recibe con su siguiente plan.

### 5.3 Invita a una amiga (reemplaza el crédito por referidos)

- Eliminar el crédito en dinero de Bs 60 y lo que dependa solo de él. Producción no tiene clientas reales.
- Cada clienta tiene un código de referido. La anfitriona lo comparte con su amiga.
- La amiga se registra en la app con ese código (o la recepcionista la registra con el código). Así queda en la base para promociones.
- La amiga recibe **una clase gratis, una sola vez en su vida**, en una clase con cupo libre que **no sea el último cupo**.
- Cada anfitriona comparte su código con cuantas amigas quiera y regala **una clase gratis por mes** (24-12-2026). La administradora puede cambiar esa cantidad, de 1 a 10, en Ajustes › Reglas del estudio, para una promoción (24-12-2026). Rige desde que se guarda: bajarla no quita clases ya dadas ni prometidas, y subirla no da la clase a quien ya se registró sin ella.
- No se promete una clase gratis que no toca: si la anfitriona ya regaló las clases del mes, ni su enlace ni la app la ofrecen (24-12-2026; la app, con las pantallas de la 1.7.0).
- La anfitriona gana **+1 clase por cada amiga nueva** que usa su código y compra su primer plan, haya recibido o no la clase gratis, sin tope (24-12-2026). Una clase suelta o una evaluación no cuentan como plan. La clase va a su plan vigente o, si no tiene uno, a su próximo plan pagado.
- El orden no importa: la anfitriona recibe su clase, una sola vez por amiga, cuando su amiga ya pagó y ya activó su cuenta, aunque recepción agregue el código después (24-12-2026).
- Un código que recepción agrega después nunca le quita la clase gratis a otra amiga que ya la tiene prometida: quien llega así recibe una solo si queda y si el plan de la anfitriona no había empezado cuando se registró. Quitar el código y volver a ponerlo cuenta como agregarlo ese día (24-12-2026).
- Pagar una evaluación no le quita la clase gratis a la amiga: una evaluación no es un plan (24-12-2026).
- Las amigas que recepción invita o a quienes les agrega el código aparecen en «Tus invitadas» y en Referidos como las demás (24-12-2026).
- Si se anula la compra de la amiga, la clase se quita si no se usó. Si se anula el plan de la anfitriona, la clase que no usó vuelve con su próximo plan (24-12-2026).

### 5.4 Campañas

Inicio de año y vacaciones: clases extra con motivo "campaña". Solo la administradora las crea. Nunca descuentos en el precio.

La campaña llega a **todas las clientas activas**, también a las fundadoras (decisión de la dueña, 17-11-2026: «TODAS las clientas no matter what»). A la que no tiene un plan vigente se le suman con su próximo plan. Una cuenta cerrada no recibe nada.

### 5.5 Catering

Beneficio confirmado; convenio, porcentaje y forma de acreditación **por definir**. Dejar preparada una tarjeta informativa en "Mi plan". Prioridad baja.

### 5.6 Clases extra

Todas las clases extra (regalo, invitación, campaña, cortesía) se registran como ajustes con motivo y autor (`AllowanceAdjustment`), sin tocar el pago. La app muestra su origen.

## 6. Nutricionista

Las consultas gratis **solo se regalan en planes trimestrales en adelante**.

| Clienta | Beneficio |
| --- | --- |
| Plan trimestral (y planes más largos, si se agregan) | 1 consulta gratis por trimestre |
| Planes mensuales, bimestrales y clase suelta (incluidas fundadoras con esos planes) | Consulta pagada: **70 Bs** (QR en la app) |

- La nutricionista cobra al estudio **50 Bs por consulta, aunque la clienta falte**: registrarlo como costo. Cada una se paga por separado ([ADR-0116](adr/0116-pay-each-trainer-by-her-own-pay-period.md)).
- La consulta incluida se usa dentro de la vigencia del plan; si no se usa, se pierde.
- Reservar y cancelar cierran **2 h 30 antes**, como en las clases (2026-12-05; antes eran 3 h). Si la clienta no asiste o cancela después, la consulta se da por usada.
- Se reemplaza la regla actual de "una por mes con plan activo".

## 7. Roles y permisos

| Persona | Rol |
| --- | --- |
| Dueña | Administradora |
| Recepcionista | Asistente |
| Instructoras | Trainer |
| Nutricionista | Nutricionista |
| Coordinadora de marketing y operaciones | **Coordinadora (rol nuevo)** |

La coordinadora gestiona la operación del estudio y **no ve ingresos ni totales**. De dinero ve solo esto:

- **La venta de un plan** (2026-12-10, [follow-up 335](design/prompts/followups/335-app-redesign-round-2-usability.md)): registra el pago, en efectivo o por QR, y ve ese monto. En la ficha de una clienta ve sus ventas, cada una con su monto.
- **«Compras sin terminar»** (2026-12-23): ve el monto de cada compra. Recepción no ve esa lista.
- **Su propio pago**, en «Mis pagos».

Aprobar un comprobante o anular una venta sigue siendo solo de la administradora.

| Acción | Administradora | Coordinadora |
| --- | --- | --- |
| Crear, modificar y cancelar clases y horarios | ✓ | ✓ |
| Asignar instructoras y reemplazos | ✓ | ✓ |
| Cancelar una clase futura, con o sin reservas (§18) | ✓ | ✓ |
| Ver y editar perfiles de clientas y sus reservas | ✓ | ✓ |
| Crear clientas nuevas y seguir su invitación (§20.25) | ✓ | ✓ |
| Ver clases restantes y vencimientos de clientas | ✓ | ✓ |
| Ver asistencia, ocupación, clientas nuevas y renovación (en cantidades) | ✓ | ✓ |
| Asignar las sucursales de una instructora y las fotos del equipo (§16.6, §20.23) | ✓ | ✓ |
| Los demás datos del personal (§20.22) | ✓ | ✗ |
| Aprobar o rechazar la pausa normal, dar la pausa por salud | ✓ | ✓ |
| Cerrar días del estudio | ✓ | ✗ |
| Lista "para contactar" del seguimiento de 90 días | ✓ | ✓ |
| Ver precios de los planes (públicos) | ✓ | ✓ |
| Registrar el pago de un plan y ver las ventas de una clienta | ✓ | ✓ |
| Ingresos, totales y caja | ✓ | ✗ |
| Aprobar comprobantes, anular ventas | ✓ | ✗ |
| Cortesías y devolución de clases | ✓ | ✗ |
| Publicar promociones en el carrusel | ✓ | ✓ |
| Dar campañas de clases extra | ✓ | ✗ |
| Su propio pago, en «Mis pagos» ([ADR-0111](adr/0111-every-paid-staff-member-reads-her-own-pay.md)) | — | ✓ |
| Pagos y comisiones del resto del equipo | ✓ | ✗ |
| Costos, resultados, proyecciones y recomendaciones financieras | ✓ | ✗ |

La coordinadora usa la web de administración (secciones operativas) y la app de staff.

## 8. Pago a instructoras

- **65 Bs por clase** con hasta 4 alumnas.
- **+8 Bs por cada alumna desde la quinta.**
- Las alumnas se cuentan con las **reservas confirmadas al cerrarse la ventana de cancelación** (2,5 h antes). Una alumna que no asiste cuenta igual, si al menos una asistió.
- **Nadie asiste:** la mitad de lo que valía la clase, desde el 9 de diciembre de 2026.
- **Clase cancelada por no llegar al mínimo:** Bs 0, desde la misma fecha (antes, Bs 25).
- Una clase sin asistencia guardada paga Bs 0 hasta que se guarde.
- **Comisión del 10 %** del **primer plan** de cada clienta que trajo la instructora, calculada sobre **lo que la clienta realmente pagó** (con descuento de fundadora, si aplica). Se liquida en el mes en que se aprueba ese pago.
- El sistema prepara el pago según el período de cada instructora: día, semana, quincena o mes ([ADR-0116](adr/0116-pay-each-trainer-by-her-own-pay-period.md)). La administradora lo aprueba. Cada instructora ve solo el suyo en "Mis pagos".
- Tarifas configurables (`PayRateRule`).

## 9. Pago a la coordinadora (lo ven la administradora y ella)

- Base: **3.500 Bs**.
- **50 Bs** por clienta nueva en plan mensual; **80 Bs** en bimestral o trimestral.
- **Bono de 400 Bs** si el porcentaje de renovación del mes alcanza la meta: 80 % (meses 1 a 6), 85 % (meses 7 a 12), 90 % (desde el mes 13). Metas configurables.
- **Renovó** = compró otro plan antes del vencimiento o hasta 7 días después.
- Una sola comisión por clienta: si la trajo una instructora, cobra la instructora y no la coordinadora.
- Clase suelta, clase de regalo y amigas invitadas no generan comisión.

## 10. Canal de adquisición

"¿Cómo nos conociste?" en el registro y en recepción: Instagram, TikTok, Facebook, Google, recomendación de una amiga, una instructora, pasé por el estudio, otro. **Si hay código de referencia, manda el código.**

## 11. Finanzas

- **Impuestos:** 16 % de las ventas (13 % IVA + 3 % IT), configurable.
- **Presupuesto de costos fijos** (mensual, para comparar con el gasto real): alquiler 8.500, coordinadora 3.500, recepción 3.400, luz/agua/internet 600, software 150, limpieza 800, contador 800, mantenimiento 100, anuncios 1.000, insumos 400. Imprevistos: 10 % sobre el subtotal (19.250). Total: 21.175 Bs.
- Los sueldos se registran como pagos reales (`SalaryPayment`).
- **Ingresos:** mostrar siempre las dos vistas: **caja** (lo cobrado) y **devengado por días de vigencia**, más las clases pendientes de dar.

## 12. Seguimiento de los primeros 90 días

- Mensajes por push e inbox de la app: el día después de su primera clase, semana 1, día 30 y día 90. (Cambiado el 23 de diciembre de 2026: el primero era «día 2» del plan, aunque todavía no hubiera venido. Ahora sale solo si su asistencia quedó marcada.)
- Alertas: 7 días sin reservar y menos de 4 clases en el primer mes.
- Después de los 90 días sigue la alerta de 7 días sin reservar, si tiene un plan y ninguna clase por delante. Los días en pausa no cuentan (24-12-2026).
- Lista "para contactar" para que la coordinadora escriba por WhatsApp a mano. Sin integración de WhatsApp por ahora.
- Claude Code redacta los textos; la dueña los aprueba.

## 13. Alcance

- **iOS:** sí. Se abre el Apple Developer Program.
- **IA:** se acepta enviar un resumen mensual agregado, sin nombres de clientas, a un proveedor externo.
- Una sola sucursal al abrir.

## 14. Plan de trabajo

- Empezar ya con la Fase 0 y la Fase 1, ajustadas a este documento.
- Ya no hace falta cambiar la ventana de cancelación a 12 h: solo centralizarla.
- Si a fines de noviembre no está todo listo, abrir con lo imprescindible: planes por días con fecha de inicio y renovación anticipada, mínimo de reservas, fundadoras, clase de regalo, canal de adquisición, cierre de caja y datos de factura. Terminar en diciembre congelamiento, equipos e impuestos. El pago a instructoras debe estar listo para el cierre del primer mes.

## 15. Pendientes que no bloquean

- Detalles del convenio de catering.
- Horarios exactos de las clases (se cargan desde la web).

## 16. Addendum del 2026-10-28

La dueña resolvió las preguntas abiertas de la revisión del lanzamiento. Estas seis decisiones ganan sobre cualquier lectura anterior de este documento.

1. **Descuento de fundadora desde el primer plan.** Una fundadora recibe el 15 % desde su primer plan, no desde el segundo. El lugar se decide, bajo el candado que ya existe, cuando se cotiza la venta (intención de compra, venta en efectivo o QR en recepción), mientras queden lugares. Se vuelve definitivo al confirmar el pago. Una fundadora nunca recibe la clase de regalo. (Las clases de campaña sí las recibe desde el 2026-11-17: ver 5.4.)
2. **Clase de pase de invitada cancelada.** Si la amiga cancela a tiempo su clase gratis, puede reservar otra. Vuelven a aplicar las reglas del pase: una clase con cupo que no sea el último cupo.
3. **Qué deshace una anulación.** La anulación deshace todo lo que salió de esa venta: el lugar de fundadora, si esa venta lo otorgó (el lugar queda libre); la clase de regalo y la clase de recompensa de la anfitriona, si aún no se usaron; las consultas incluidas en la suscripción anulada (se cancelan, así que su costo de 50 Bs deja de contar); las entradas en lista de espera de la clienta atadas a esa suscripción; y las reservas futuras, como hoy. Cada reversión queda auditada.
4. **Cierre de caja y anulaciones.** Una venta en efectivo anulada sigue en el efectivo esperado del cierre de caja, porque no se devuelve dinero. Aparece en su propia línea: «Ventas anuladas (efectivo en caja): Bs N». Si alguna vez se devuelve dinero, la administradora lo registra como una salida.
5. **«Renovó» para el bono.** Se mide por la fecha de compra, como ya dice la sección 9. Una renovación es otro plan real cuyo pago se aprobó (fecha de Bolivia) antes del fin del anterior, o hasta 7 días después, sea cual sea la fecha de inicio que ella eligió. El bono y los indicadores usan esta única definición.
6. **Sucursales de una instructora.** La coordinadora puede asignar las sucursales de una instructora (`PUT /staff-members/{id}/branches` y el control de la web de administración). Cualquier otra escritura sobre el personal sigue siendo de la administradora.

## 17. Addendum del 2026-10-29

7. **Un rechazo no gasta la pausa (§2.4).** «Una vez por plan» cuenta solo las pausas solicitadas o aprobadas. Una pausa rechazada no gasta la única del plan. La clienta puede volver a pedirlo con fechas nuevas.
8. **Una evaluación pagada y confirmada solo se reprograma (§6).** No se cancela y no hay devolución. La clienta elige otro turno disponible hasta 2 h 30 antes del turno original (eran 3 horas hasta el 2026-12-05); el pago y el comprobante siguen con la evaluación. Si cancela el estudio o la nutricionista, tampoco hay devolución: la evaluación queda para que ella elija otro turno, y recibe un aviso. Una evaluación pagada con el pago pendiente se cancela y el pago queda rechazado, como hoy. La incluida se cancela como hoy. Si no se presenta, se da por usada.

## 18. Addendum del 2026-11-02

Decisiones de la dueña en el [recorrido a mano del 2026-11-02](reviews/2026-11-02-hand-walkthrough.md).

9. **El precio con descuento se redondea al boliviano entero (§5.1, nota 22).** El estudio cobra en bolivianos enteros. El precio de fundadora se redondea al boliviano más cercano al calcularlo, y ,50 sube: Bs 590 − 15 % = 501,50 → **Bs 502**; 290 → **247**; 1050 → **893**. El descuento es lo que falta para el precio de lista. El monto guardado en la venta, el que ve la clienta, el que cobra la recepcionista, el del QR y el efectivo esperado del cierre de caja son el mismo. Las ventas ya hechas no se reescriben.
10. **Días para reservar por adelantado (§3, nota 23).** Es una regla de **Reglas del estudio**, **7 días** por defecto, editable de 1 a 30 desde la web. Con la 1.7.0 pasa a **8** (confirmado el 2026-12-24): la administradora lo cambia ahí. Cuenta días de Bolivia desde hoy, hoy incluido: con 7, la clienta reserva de hoy al sexto día siguiente, los siete días que muestra la tira de las apps. El backend la hace cumplir al reservar, al sumarse a la lista de espera y al reprogramar, por la clienta y por el equipo en su nombre (código `booking_window_exceeded`). Cancelar una clase (dueña o coordinadora) no tiene ese límite.
11. **Una clase futura sin reservas se puede cancelar a mano (§3.2, nota 24).** Feriado, instructora enferma: la dueña o la coordinadora la cancelan aunque nadie haya reservado. Ya no existe el código `session_has_no_bookings`. La revisión automática del mínimo sigue cancelando las que nadie canceló.
12. **No hay venta en efectivo encima de un QR en recepción pendiente (§4.2, nota 21).** Mientras el comprobante que subió la recepcionista espera la aprobación de la dueña, el backend rechaza una venta en efectivo para esa clienta, de ese plan o de otro (`payment_pending_exists`), como ya rechaza cualquier compra con un pago pendiente. Por eso la app del equipo dice «Pago por confirmar» en su ficha, tenga plan o no, y no ofrece «Registrar pago» hasta que se resuelva.
13. **Códigos de referido legibles y editables (§6, nota 4).** Toda clienta y toda entrenadora tiene un código que sale de su nombre, en mayúsculas, sin tildes ni espacios: Lucía Fernández → `LUCIA`; si ya existe, el apellido (`FERNANDEZ`); después `LUCIA2`, `LUCIA3`. La entrenadora lo recibe al crearla, o al pasar a ese rol. Los `REF-…` y las entrenadoras sin código se convirtieron una vez (migración aprobada por la dueña el 2026-11-03). Cada una cambia el suyo: la clienta desde **Invita a una amiga**, la entrenadora desde **Perfil** → **Tu código de referido**; la dueña sigue pudiendo cambiar el de una entrenadora desde la web. Reglas: de 3 a 20 letras, números o guiones; un cambio cada 30 días; no se permiten palabras reservadas (EMMA, ADMIN, STAFF, PILATES y parecidas) ni insultos; un código que alguien tiene o tuvo no se reutiliza. Al cambiarlo, el anterior deja de funcionar, y las amigas que ya se registraron con él siguen contando para ella: la atribución sale de la dueña del código, no del texto.
14. **Lugares que quedan del precio de lanzamiento (§5.1, nota 13).** «Elige tu plan» muestra «Oferta por tiempo limitado · 15 % en tu plan» mientras el 15 % aplica a la clienta. Con 10 lugares o menos, la franja dice «¡Quedan solo N lugares con 15 % de descuento!» en el tono fuerte. La API manda el número solo cuando son 10 o menos. La clienta nunca ve «Fundadora» ni el total de 40.
15. **Versión de cada build de tienda (ADR-0107).** Sigue semver y nadie la escribe a mano: **Create native release** pregunta el tipo de cambio y calcula el número. **patch** (por defecto) para arreglos y ajustes sin funciones nuevas visibles, o un build nativo solo por una librería o un permiso (1.0.2 → 1.0.3); **minor** cuando hay algo nuevo que la clienta o el equipo pueden usar (→ 1.1.0); **major** para un rediseño completo o cuando se obliga a actualizar porque la versión vieja deja de funcionar con la API (→ 2.0.0). Una actualización OTA, solo JavaScript, no cambia la versión. Decidido por la dueña el 2026-11-03.
16. **La asistencia se marca desde que empieza la clase (§3).** La entrenadora puede marcarla en cuanto la clase empieza, durante la clase y después; no hay hora de cierre. Antes de empezar, la lista dice «Podrás marcar asistencia cuando empiece la clase.» Decidido por la dueña el 2026-11-03.
17. **«Enviar comentarios» no muestra datos técnicos.** La versión de la app, la compilación, el sistema y el rol viajan solos con el comentario; la pantalla no los menciona. Decidido por la dueña el 2026-11-03.
18. **Cada cuánto se hace un build de tienda (ADR-0107).** Siempre que cambie algo nativo; una vez al mes (el primer lunes, con **patch**) si salieron actualizaciones OTA desde el último build; y al menos una vez al año por el nivel de API que exige Google Play (hasta fines de agosto) y la actualización del SDK de Expo. Todo lo demás sale por OTA. Decidido por la dueña el 2026-11-03.

## 19. Addendum del 2026-11-04

Hallazgos del segundo recorrido a mano (2026-11-04). La dueña dio confianza general para decidir; estas son las opciones recomendadas, tomadas así.

19. **Una revisión del mínimo que no corrió se hace cuando vuelve el worker (§3.2, §8).** (Los Bs 25 de este punto valen solo para clases anteriores al 2026-12-09; desde ese día son Bs 0.) Si el worker estaba apagado cuando tocaba la revisión de las 3 h, la hace al volver. Si la clase todavía no empezó, se aplica la regla de siempre: con menos reservas que el mínimo se cancela como `minimum_not_met`, se devuelve la clase a cada reservada, se avisa a todas y a la instructora, y la instructora recibe los **25 Bs**. Si la clase ya empezó o terminó: sin ninguna reserva se cancela como `minimum_not_met`, sin avisos (nadie la iba a tomar), y la instructora recibe los 25 Bs; con alguna reserva se deja como está, porque la clienta puede estar en la sala y la asistencia se marca durante o después de la clase, y se paga como clase con las reservas al cierre de la ventana. El sueldo nunca paga como dictada una clase cuya revisión del mínimo no corrió: no aparece hasta que el worker la revisa. Así una caída o un deploy largo no deja clases vacías «programadas» ni líneas de «0 alumnas» a Bs 65. Opciones descartadas: dejar sin tocar las clases que ya empezaron (era la regla anterior, y dejaba pagar clases vacías), cancelar también las que ya empezaron con reservas salvo que tengan «Asistió» (un reinicio del worker a los dos minutos de empezar cancelaba una clase que se estaba dictando; lo encontró la revisión del PR) y solo no pagarlas sin cancelarlas.
20. **El `+591` de un celular es implícito (§4, §7).** Decidido por la dueña el 2026-11-04. Un celular de Bolivia son 8 dígitos que empiezan con 6 o 7 (regla reemplazada el 2026-11-25 por la decisión 27: hoy decide la base de Google). La web (Nuevo miembro) y las apps (Nuevo cliente, Editar perfil) aceptan los 8 dígitos solos, con espacios o guiones, o con `+591` delante, y siempre guardan `+591 XXXXXXXX`. El backend hace lo mismo con lo que recibe, y guarda tal cual, sin rechazarlo, un número que no es un celular de Bolivia, para que una app anterior siga funcionando. Los teléfonos ya guardados sin `+591`, del equipo y de las clientas, y los de los contactos de promociones copiados de cuentas cerradas, se corrigieron una vez con una migración de datos, aprobada por el usuario el 2026-11-05.
21. **El inicio de sesión de la web lleva el logo (DES-007).** Decidido por la dueña el 2026-11-05: propuesta **A · Panel con el logo**. Iniciar sesión, «¿Olvidaste tu contraseña?» y «Crea tu contraseña» parten la pantalla en dos: a la izquierda el logo de Emma Pilates Studio en color sobre Rosa tinte, a la derecha el formulario sobre Marfil, sin tarjeta. En el celular el logo va en una franja arriba. «Demasiados intentos» deja de ser texto rojo y usa el mismo aviso de espera que la recuperación.

## 20. Addendum del 2026-11-05

22. **La administradora edita los datos de las demás personas del equipo (§7).** Decidido por la dueña el 2026-11-05: «como admin debería poder editar cualquier cosa de todas las demás». En **Estudio › Personal › Editar miembro** cambia el **nombre** y el **teléfono** de cualquier otra persona, activa o pendiente, además del rol y las sucursales. El teléfono sigue la regla del §19.20 (se guarda `+591 XXXXXXXX`; desde la decisión 27 un celular es el que la base de Google reconoce), y un teléfono guardado antes de esa regla se puede dejar como está. Cada cambio queda en la auditoría con el valor anterior y el nuevo. El **correo** de una persona pendiente se cambia con **Cambiar correo** de la tarjeta de invitación, como hasta ahora. El correo de una cuenta **activa** es con el que entra, y no se cambia sin que el correo nuevo lo confirme: la app del equipo y la web todavía no tienen la página que abre ese enlace, así que por ahora queda fijo y su cambio confirmado espera un diseño (FIX-039). La coordinadora sigue pudiendo solo asignar las sucursales de una entrenadora, y nadie edita su propia cuenta desde Personal. En la ficha de una clienta, **Editar perfil** ya dejaba a la administradora (y a la coordinadora) cambiar el nombre y el teléfono; el correo lo cambia la clienta desde su app, con confirmación, y un cambio pedido por el estudio también espera FIX-039.

23. **El equipo tiene foto de perfil (§7).** Decidido por la dueña el 2026-11-05: propuesta **A · Botones a la vista** (DES-008). Cada persona del equipo sube su foto desde **Perfil** en la app del equipo; la **administradora y la coordinadora** la suben, cambian o quitan desde la web (**Estudio › Personal**, el panel de la persona) para cualquiera del equipo. La foto tiene «Cambiar foto» y «Quitar foto» a la vista, como en Editar perfil de la clienta, se recorta al centro en un círculo y se guarda apenas termina de subir. Se ve junto al nombre de la entrenadora en la app de la clienta (Reservar, el detalle de la clase, Mis reservas), en la web (Personal, el panel de la persona, el botón de la cuenta arriba a la derecha, Horario) y en la app del equipo (Perfil, el detalle de la clase, Horario). Sin foto se ven las iniciales, como hasta ahora. La app no pide permiso de cámara: la foto sale de la galería. Una foto quitada o reemplazada se borra enseguida, como la de la clienta (ADR-0076), y cada cambio queda en la auditoría.

24. **El Horario muestra las clases canceladas y «Editar sesión» se ordena (DES-009).** Decidido por la dueña el 2026-11-05.
    - Las clases canceladas ya no desaparecen. Quedan en su lugar, apagadas y con el motivo, en el Horario de la web y en la agenda de la entrenadora: «Cancelada · mínimo no alcanzado» (revisión de las 3 h), «Cancelada por el estudio» (la canceló la administradora o la coordinadora) o «Serie en pausa» (la retiró la pausa de su serie). Al tocarla en la web se abre solo para leer; en la agenda no se toca, porque no hay asistencia que marcar. Una clase retirada porque se cambió o se terminó su serie no se muestra: es planificación, no una cancelación, y la clase nueva ocupa su lugar.
    - El riel de la web empieza en **Inicio**, sin la «E» arriba; la marca queda en «Emma Pilates Studio» de la barra superior.
    - **Editar sesión** sigue la propuesta **A · Lista y acciones abajo**. Arriba, «Reservaron (n)» con un botón chico **+ Reservar** y la lista simple de reservas. Debajo, **Aplicar cambios a** (Solo esta sesión / Esta y las futuras) justo encima de los campos. Abajo, Guardar y **Cancelar esta clase**. Al final, una fila «Serie semanal» con **Pausar la serie** y **Terminar la serie**, visibles en los dos modos.

25. **La coordinadora crea clientas nuevas (§7).** Decidido por la dueña el 2026-11-05: «quiero que la coordinadora pueda agregar nuevos clientes también». En la app del equipo, **Buscar cliente** le muestra **+ Nuevo cliente**, con el mismo formulario y las mismas reglas que la recepcionista: el enlace de activación por correo, el límite de correos por persona del equipo, y la auditoría a su nombre. En la ficha de la clienta que creó sigue la invitación como la recepcionista: **Reenviar enlace**, **Cambiar correo** y **Cancelar invitación**. Desde el 2026-12-10 también registra el pago de un plan y ve ese monto, sin totales (§7); antes no podía. La web no tiene una pantalla para crear clientas para nadie; si se agrega, la coordinadora también la tendrá.

26. **La factura se sube y la clienta la recibe en «Mis facturas» (§4.5, DES-011).** Decidido por la dueña el 2026-11-05: sigue sin SIAT. La **administradora, la coordinadora y la asistente** suben la factura emitida (PDF, JPG o PNG, hasta 10 MB) en un pago confirmado, desde la web o desde la app del equipo; subirla deja el pago «Factura emitida» con quién y cuándo, y la clienta recibe el aviso «Tu factura está lista» y la descarga en **Mis facturas** (Perfil). «Reemplazar» y «Quitar factura» no borran el archivo: queda oculto y registrado. Sus tres respuestas: (1) **desaparece «Marcar emitida»**: un pago queda emitido solo subiendo el archivo; las marcas antiguas dicen «Emitida · sin archivo» con «Subir factura»; (2) **no se sube factura a un pago «Sin factura»**, solo a pagos con NIT o CI y nombre; (3) **la factura de un pago anulado sigue visible** para la clienta, con la nota «Pago anulado». «Revisar pago» de la app del equipo muestra si pidió factura y a nombre de quién. Diseño: follow-up 248 (`design/v2/propuestas-factura/`).

## 21. Addendum del 2026-11-25

27. **Los celulares se validan con la base de números de Google (§4, §7).** Decidido por la dueña el 2026-11-25, después de que la regla «8 dígitos que empiezan con 6 o 7» rechazó el celular real de un tester (`+591 57007684`, un número de WhatsApp). Ya nadie mantiene a mano prefijos ni largos: la web, las apps y el backend preguntan a **libphonenumber** de Google (`libphonenumber-js` con la base completa) si el número es válido para el país elegido y si es un **celular** (o un número que puede ser fijo o celular, como en Estados Unidos y Canadá). Un fijo, como `+591 22123456` de La Paz, se sigue rechazando. La lista de países ofrece todos los que la base conoce, con Bolivia elegida y los mismos frecuentes (Argentina, Brasil, Chile, Perú, Paraguay). El mensaje es uno solo para todos los países: «Ese número no parece un celular de <país>.». Se guarda igual que antes, `+<código> <dígitos>` (por ejemplo `+591 71234567`), así que no hace falta ninguna migración y los números ya guardados siguen valiendo.

## 22. Addendum del 2026-12-22

28. **Pausa por salud (§2.4, [ADR-0017](../booking/docs/adr/0017-pause-a-plan-for-health.md)).** Decidido por la dueña el 2026-12-22. La **administradora o la coordinadora** pausa el plan de una clienta desde su ficha, sin aprobación; la clienta no la pide en la app. Sirve para cualquier plan pagado, sin máximo de días, y no gasta la pausa normal de 15 días. Se elige el **último día en pausa**, y puede empezar en el pasado, desde el día en que dejó de venir, si no asistió a ninguna clase después; la coordinadora, hasta 60 días atrás, y más atrás solo la administradora. El plan se alarga los mismos días y el próximo plan se corre con él. Las clases reservadas dentro se cancelan y se devuelven; las que perdió desde que dejó de venir también. No cambian la asistencia ni el pago de la entrenadora. La nota es privada: solo la ven la administradora y la coordinadora. Al quitar la pausa se borra también la nota; al terminarla, no (24-12-2026). La clienta lee «Tu plan está en pausa hasta el …», nunca el motivo, y la recepcionista ve solo las fechas. La administradora recibe un aviso cuando la coordinadora da, cambia o termina una. Una fundadora conserva su beneficio, o lo recupera si lo había perdido por ese corte, desde su próxima compra y sin devoluciones. Los casos, con ejemplos, están en el [follow-up 347](design/prompts/followups/347-health-pause.md).
