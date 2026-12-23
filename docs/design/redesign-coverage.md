# Cobertura del rediseño de las apps (opción 3)

Qué tablero nuevo cubre cada pantalla y cada estado de la app de clientas y de la app del equipo, en celular y en tablet. La web de administración no entra en este rediseño.

Las cuatro tablas se generan con `node docs/design/redesign/kit/coverage.cjs` y no se editan a mano:

| Superficie | Tabla | Tableros redibujados | Estados del inventario dibujados |
|---|---|---|---|
| Clientas en celular | [`client-phone.md`](./redesign-coverage/client-phone.md) | 479 de 479 | 263 de 265 |
| Equipo en celular | [`staff-phone.md`](./redesign-coverage/staff-phone.md) | 470 de 470 | 297 de 297 |
| Clientas en tablet | [`client-tablet.md`](./redesign-coverage/client-tablet.md) | 56 de 56 | 32 de 32 |
| Equipo en tablet | [`staff-tablet.md`](./redesign-coverage/staff-tablet.md) | 73 de 73 | 69 de 69 |

Los tableros nuevos de cada lote ya cuentan en el total de su carpeta: por eso el total de clientas en celular pasó de 184 a 234 con el lote 2, a 307 con el lote 3, a 396 con el lote 4 y a 478 con el lote 5. Por eso el total de las cuatro superficies crece de lote en lote (437 después del lote 2, 510 después del lote 3, 599 después del lote 4, 681 después del lote 5 y 708 después del lote 6, en el que la tablet de clientas pasó de 27 a 54, 721 con las referencias del equipo, que suman 13 tableros de tablet, 786 con el lote 7, que suma 65 tableros nuevos del equipo en celular, 847 con el lote 8, que suma 61, 1.019 con el lote 9, que suma 172, 1.075 con el lote 10, que suma 56 tableros de tablet del equipo, y 1.078 con las decisiones de la dueña, que suman «Tus invitadas» en celular y en tablet): cada lote suma como tableros nuevos los estados del inventario que no tenían uno. Un tablero «Pendiente» sigue en el estilo anterior hasta que llegue su lote.

## Lotes

| Lote | Qué cubre | Follow-up | Estado |
|---|---|---|---|
| 1 | Sistema del rediseño y pantallas de referencia de las dos apps, en celular y tablet | [296](./prompts/followups/296-app-redesign-system-and-reference-boards.md) | Exportado |
| 2 | Clientas en celular: acceso, Inicio, notificaciones y página de invitación (105 tableros: 55 redibujados y 50 nuevos) | [297](./prompts/followups/297-app-redesign-client-access-home.md) | Exportado |
| 3 | Clientas en celular: Reservar, detalle de clase, Mis reservas y Reprogramar (108 tableros: 35 redibujados y 73 nuevos) | [298](./prompts/followups/298-app-redesign-client-booking.md) | Exportado |
| 4 | Clientas en celular: planes, pago, Mi plan, congelar y facturas | [299](./prompts/followups/299-app-redesign-client-plans-payment.md) (planes y pago: 58 tableros, 22 redibujados y 36 nuevos) y [300](./prompts/followups/300-app-redesign-client-my-plan-invoices.md) (Mi plan, congelar y facturas: 67 tableros, 19 redibujados y 48 nuevos) | Exportado |
| 5 | Clientas en celular: evaluaciones, Invita a una amiga, Perfil y cuenta | [301](./prompts/followups/301-app-redesign-client-evaluations-invites.md) (evaluaciones e Invita a una amiga: 73 tableros, 28 redibujados y 45 nuevos) y [302](./prompts/followups/302-app-redesign-client-profile-account.md) (Perfil y cuenta: 53 tableros, 16 redibujados y 37 nuevos) | Exportado |
| 6 | Clientas en tablet (50 tableros: 23 redibujados y 27 nuevos; además 16 de Mis reservas en celular) | [303](./prompts/followups/303-app-redesign-client-tablet.md) | Exportado |
| 7a | Equipo: referencias de cada rol y cada flujo grande, en celular (14 tableros redibujados) y en tablet (13 nuevos y 3 reexportados) | [304](./prompts/followups/304-app-redesign-staff-reference.md) | Exportado; el resto del equipo espera la aprobación de la dueña |
| 7 | Equipo en celular: acceso, instructora, nutricionista, Hoy y caja (104 tableros: 39 redibujados y 65 nuevos) | [305](./prompts/followups/305-app-redesign-staff-access-day.md) | Exportado; el lote 8 espera a que la dueña lo indique |
| 8 | Equipo en celular: clientas, reservas, cobros, Para contactar y Horario (104 tableros: 43 redibujados y 61 nuevos) | [306](./prompts/followups/306-app-redesign-staff-clients-bookings.md) | Exportado; el lote 9 espera a que la dueña lo indique |
| 9 | Equipo en celular: administradora, perfil, notificaciones y pagos (242 tableros: 69 redibujados y 173 nuevos) | [307](./prompts/followups/307-app-redesign-staff-admin-profile-pay.md) | Exportado; el equipo en celular queda completo |
| 10 | Equipo en tablet (56 tableros nuevos; además 9 de celular corregidos) | [308](./prompts/followups/308-app-redesign-staff-tablet.md) | Exportado; la app del equipo queda completa en celular y en tablet |
| 11 | Decisiones de la dueña: «Tus invitadas», Reservar, Mis reservas y Mi agenda con los textos de la opción 3 (117 tableros: 114 redibujados y 3 nuevos) | [309](./prompts/followups/309-app-redesign-owner-decisions.md) | Exportado; solo quedan sin tablero CP-B-44 (decisión 1) y CP-D-7 (no se alcanza) |

La dueña pidió el 2026-11-29 terminar toda la app de clientas, en celular y en tablet, antes de empezar con el equipo, y confirmar antes de arrancar el equipo.

## Comprobación de nueve preguntas

Cada tablero pasa por las nueve preguntas de `design/system/SYS-rediseno-4-reglas.dc.html` antes de cerrar su lote. Aquí se anotan los que no la pasan y por qué.

| Lote | Tablero | Pregunta | Por qué |
|---|---|---|---|
| 1 | `E-I06` Tomar asistencia · falta marcar | 2 · un botón sólido | El estado dibujado tiene «Guardar asistencia» desactivado, así que no hay botón sólido. Es lo que hace el código mientras falta marcar a alguien. |
| 1 | `C03`, `C05`, `C18`, `E-D01`, `E-D02a`, `E-I01` y sus versiones de tablet `05T`, `18T`, `E-D01T`, `E-I01T` | 2 · un botón sólido | Son pantallas de lista o de menú sin una acción principal en el código: no llevan botón sólido. La regla se lee «uno como máximo»; así lo mide el revisor. |
| 1 | `C02`, `C02p`, `C03`, `C05`, `C18` y sus versiones de tablet | 8 · el texto coincide con el código | Llevan a propósito las palabras de la opción 3 donde difieren del código. Ver «Decisiones abiertas». |
| 2 | `C01b` y los demás estados de «Crea tu cuenta» | 9 · cabe lo esencial sin desplazar | El formulario no cabe en 844 px. Se dibuja al inicio y al final de su desplazamiento; los estados con errores en todo el formulario llevan dos tableros. |
| 2 | `C02c` Inicio · pago en revisión | 2 · un botón sólido | El código no tiene acción principal en ese estado. |
| 2 | `C02d`, `C02d2`, `C02d3` Inicio · pago rechazado | 4 · nada cortado ni encimado | El sobretítulo «No pudimos confirmar tu pago» pasa a dos líneas junto al monto. No se corta. |
| 3 | `C05e` Historial vacío | regla 24 · siguiente paso | El código no ofrece ningún paso en el historial vacío; se dibuja la ilustración y la frase. |
| 3 | `C04d`, `C04e`, `C04f`, `C04i`, `C04j`, `C04p`, `C04q`, `C04r` y variantes | 2 · un botón sólido | El botón del detalle está desactivado o es el de cancelar (Destructivo): no hay sólido. |
| 4 | `C12i2`, `C12i7` Congelar con datos faltantes | 9 · cabe lo esencial sin desplazar | Se dibujan arriba para que se vea el aviso «Falta(n) … dato(s)»; «Enviar solicitud» queda abajo, fuera de la pantalla. |
| 4 | `C12d`, `C12d2`, `C12e`, `C12f` Mi plan con la tarjeta de congelamiento abierta | 4 · nada encimado | «Detalles» sigue bajo la barra de pestañas: la tarjeta abierta alarga la página. Es contenido que se desplaza, no un corte. |
| 1 | Todos | 9 · texto ampliado | No se dibujó ningún tablero con texto ampliado al 200 %; las filas crecen en alto por construcción, pero no está comprobado. |

## Decisiones de la dueña (2026-12-01)

La dueña tomó las decisiones que quedaban abiertas. Los tableros ya las siguen ([follow-up 309](./prompts/followups/309-app-redesign-owner-decisions.md)); la app cambia al programar el rediseño.

| # | Tema | Decisión |
|---|---|---|
| 1 | Iniciales de otras clientas | La app de clientas no las muestra; el equipo sí ve quién va. |
| 2 | «Tus invitadas» | Se dibuja con el nombre y la inicial de sus propias invitadas: la regla 34 no se aplica a ellas (`C16s`, `C16h2`, `16Ts`, `16Th2`). |
| 3 | Etiquetas «1 lugar» y «Llena» | Sí, en todo Reservar. |
| 4 | Punto bajo los días con reserva | Sí, en todo Reservar. |
| 5 | Promoción | Franja compacta «Promoción · 1 de 3», sin «Ver más», sin enlace ni detalle. |
| 6 | Textos de la opción 3 | Ganan en todos los casos donde difieren del código (tabla «Donde la opción 3 dice algo distinto del código»). |
| 7 | Tablet del equipo en dos columnas | Sí, como está dibujada. |
| 8 | Mi agenda | La próxima clase arriba y la semana debajo, con la tarjeta de `E-I01` en todos los tableros. |
| 9 | Cargando | Esqueleto con la forma de la pantalla; el logo solo en la apertura. |
| 10 | Botones que borran o terminan algo | Destructivo de contorno. |

Los estados de la tabla «Estados del inventario que parecen un error del código» se corrigen al programar el rediseño, sin otra decisión de la dueña, salvo los que cambien una regla del estudio. Las demás tablas de esta sección quedan como registro de lo que se decidió en cada lote.

### Las tres propuestas que la app no tiene hoy

Decididas: «1 lugar», «Llena» y el punto van en todo Reservar, en celular y tablet (decisiones 3 y 4); «Ver más» se quitó (decisión 5); el 2026-12-04 la tarjeta pasó a todo el ancho, con puntos, y abre la imagen (seguimiento 319).

1. **La etiqueta «1 lugar»** (C03 y 03T). Hoy la fila dice «11 de 12» y debajo «Queda 1 lugar».
2. **El punto bajo los días con reserva** en la tira de días de Reservar (C03 y 03T).
3. **«Ver más» en la promoción** (C02p). Hoy la promoción no se puede tocar.

### Donde la opción 3 dice algo distinto del código

Gana la opción 3 (decisión 6): los tableros la siguen en todas las pantallas y la app cambia. Desde el follow-up 309 eso incluye Reservar, el detalle de la clase y Reprogramar («7 lugares», «Llena»), la tarjeta de la próxima reserva («Cancelas gratis hasta…») y Mis reservas en tablet (Próximas e Historial lado a lado).

| Tablero | Opción 3 (dibujado) | Código de hoy |
|---|---|---|
| C03, 03T Reservar | Lugares libres en palabras: «7 lugares», «Llena» | Lugares ocupados: «4 de 12», con «Quedan 2 lugares» debajo cuando quedan pocos, y «Lleno» |
| C02, 02T Inicio | Anillo «35 de 36» | Cifra «35» con «restantes», sin el total |
| C02, 02T Inicio | Etiqueta «En 3 días» y enlace «Ver mi reserva» en la tarjeta | La tarjeta entera lleva a Mis reservas; muestra «5 de 8 libres» |
| C02, C05 y tablet | Sin iniciales de otras clientas (regla 34) | La tarjeta de la próxima clase muestra hasta cinco iniciales de quienes van |
| C02p Inicio con promociones | Tarjeta compacta a todo el ancho con «Promoción · 1 de 3», puntos debajo y el círculo que late; al tocarla, la imagen en pantalla completa (seguimiento 319, que reemplaza parte de la decisión 5) | Carrusel de tarjetas grandes con puntos, sin contador escrito |
| C05, 05T Mis reservas | «Cancelas gratis hasta…» en la tarjeta de la próxima reserva | Esa frase solo sale en el detalle de la clase |
| C05, 05T Mis reservas | «Reservar otra clase» al final de la lista | Ese botón solo existe en el estado vacío, como «Reservar una clase» |
| C05, 05T Mis reservas | Las reservas siguientes abren su detalle con una flecha | Cada reserva trae su propio enlace «Cancelar reserva» o «Reprogramar» en la lista |
| C18, 18T Perfil | Plan resumido con anillo bajo los datos | Fila «Plan actual» con la etiqueta «Activo» dentro del grupo «Tu plan» |
| C18 Perfil | «3 sin leer» como etiqueta | Texto en negrita, sin forma de etiqueta |
| 02T Inicio en tablet | Lista «Tus próximas clases» | No existe; en su lugar van el botón, las promociones y los accesos |
| 05T Mis reservas en tablet | Próximas e Historial lado a lado, sin selector | Selector «Próximas / Historial» en la fila del título y las reservas en dos columnas |
| C05, 05T Mis reservas | Rótulo «Después» sobre las reservas siguientes | No hay rótulo; las reservas van una tras otra |
| 05T Mis reservas en tablet | Etiquetas «Asististe» y «Cancelada» y enlace «Ver todo el historial» en la columna Historial | El historial es la otra opción del selector; sus textos se dibujan con el código en el lote 3 |
| 03T Reservar en tablet | «1 lugar» en la lista y en el detalle | Detalle con «1 de 8 libres» |
| E-D02a, E-D02aT Pagos pendientes | Rótulo «Por revisar» con «3 pagos» sobre la lista | La lista no tiene rótulo |
| E-I01, E-I01T Mi agenda | Cupo como «8 de 8», «3 de 8» (texto del código) | Es una fracción, que la regla 17 pide evitar; la opción 3 la mantiene para el equipo |
| E-I01 Mi agenda | Enlace «Ver la lista» en la tarjeta | La tarjeta entera abre la lista |
| E-I06 Tomar asistencia | Título «Asistencia» y volver con «Agenda» | La pantalla no tiene título; «Asistencia» es el rótulo de la lista |
| E-D01 Hoy | Enlace «Revisar» en la tarjeta | La tarjeta entera abre Pagos pendientes |
| Tablet del equipo | Lista y detalle lado a lado (agenda con lista, pagos con revisión) | La app del equipo no tiene distribución de tablet: estira la del celular o la centra a 560 pt |

### Donde el sistema decidió porque la opción 3 no alcanzaba

| Tema | Decisión |
|---|---|
| Miniatura por tipo de clase | Mat usa la cobra, Reformer el reformer y Cadillac la plancha. La opción 3 usaba el estiramiento lateral para Mat. Los tipos de clase son datos: uno que no empiece por esas palabras usa el estiramiento lateral. |
| Etiqueta sobre la tarjeta principal | Blanca con texto rosa profundo. La translúcida de la opción 3 daba 3,7:1. |
| Clase llena | Fila blanca con la etiqueta «Llena», sin atenuar el texto. Atenuarlo bajaba el contraste. |
| Aviso de cupo semanal | Línea con icono sobre blanco, no directamente sobre el fondo, para que el texto pequeño siempre esté sobre casi blanco. |
| Botón principal desactivado | El mismo rosa al 40 %, con el motivo como texto (seguimiento 349). El secundario sigue con contorno punteado. |
| Inicio de sesión | Sin encabezado del sistema: el logo ocupa su lugar. |
| Barra de pestañas en tablet | Flotante y centrada, de 460 px, igual que en celular. El código de clientas usa hoy una barra blanca a todo el ancho con el icono al lado del texto. |
| Encabezado del Inicio del equipo | Cápsula con el rol (y la fecha en la instructora), la campana junto al título y sin avatar, como en el código. El Inicio de clientas lleva la fecha, la campana y el avatar. La regla 1 pide campana y avatar en el Inicio de cada app. |
| Etiqueta de estado | Rectángulo redondeado chico, distinto de la píldora de filtros y botones, para que no parezca tocable. Las que piden atención («1 lugar», «3 sin leer») usan el mismo relleno rosa profundo que «seleccionado». |
| Degradado de la tarjeta principal | Empieza en #9C6864, un tono entre Palo de rosa y Rosa profundo que no está en la escala. Ningún texto se apoya en ese extremo. |
| Roles con cinco pestañas (asistente, coordinadora) | La misma barra con cinco pestañas. El revisor acepta de tres a cuatro; se ajusta cuando se dibujen en el lote 6. |

### Decisiones del lote 2

| Tema | Decisión |
|---|---|
| Botón blanco dentro de una tarjeta | Las acciones que el código pone como botón blanco dentro de la tarjeta («Comprar un plan», «Reservar mi clase gratis», «Mi plan», «Subir otro comprobante») son el botón sólido de la pantalla, debajo de la tarjeta principal. |
| Avisos de pago y de congelamiento en el Inicio | Son la tarjeta principal, y la próxima clase baja a una fila blanca, como hace el código. |
| «Te invitó Lucía» | Lleva un icono de regalo en lugar de las iniciales de la amiga (regla 34). |
| «Borrar» al deslizar una notificación | En Destructivo sobre fondo claro; el código usa un relleno rosa profundo. |
| «Sin conexión» | Aviso informativo bajo el saludo, para que el encabezado no se mueva; el código pone una franja encima de la pantalla. |
| Cargando | La forma de la pantalla en tonos rosa (regla 26); el código muestra el logo que respira. |
| Páginas de resultado (correo verificado, enlace vencido…) | Título a la izquierda y una tarjeta blanca con un disco de icono, no la insignia centrada del código. Las que el código firma con la marca llevan el logo chico sobre el título. |
| Errores de campo | Sin el «!» inicial del código: el error ya lleva el icono de alerta. |
| Fondo de los formularios largos | Sin rama ni mancha inferior, que bajaban el texto pequeño de AA. |
| Ventanas del sistema (Face ID, guardar contraseña, teclado) | Bloques neutros, no una imitación del sistema. |
| Página de invitación en computadora | Las dos tiendas en contorno; el código tiene dos botones sólidos. |
| Bandera del país | Es el emoji que muestra el código. Es contenido, como una foto, y no cuenta para la regla de la paleta. |
| Página de invitación en celular | Sin la banda Rubor que el código dibuja arriba: lleva el fondo del sistema y la marca en una cápsula. |
| Datos de ejemplo entre tableros | Las notificaciones (`C19`) y el Inicio congelado (`C02g`) usan fechas de congelamiento distintas, y «Desde Bs 560» en `C02b` no cuadra con «Paquete de 8 clases · Bs 502» en `C02c`. Son ejemplos sueltos, no un mismo recorrido. |
| Miniaturas por tipo de clase | Usan una versión de trazo más grueso (`ill/*_t.png`) para que la figura se distinga a 48 px. |
| Hojas decorativas de la tarjeta del plan | Se quitaron: pisaban el texto cuando la línea del plan ocupa dos renglones (regla 13). |
| `C02s` Inicio desplazado hasta abajo | Queda igual a `C02`: sin promociones todo cabe y no hay nada que desplazar. Puede retirarse. |
| `C02i` | Se partió en tres: cargando (`C02i`), error (`C02i2`) y sin conexión (`C02i3`). El tablero viejo los juntaba en una pantalla. |

### Decisiones del lote 3

| Tema | Decisión |
|---|---|
| CP-B-44, iniciales de otras asistentes en la próxima reserva | No se dibuja: la regla 34 lo prohíbe. Es el único estado del inventario de este lote sin tablero; queda como decisión de la dueña si el código debe dejar de mostrarlas. |
| Cupo fuera de los tableros de referencia | Reemplazada por las decisiones 3, 4 y 6: «7 lugares», «1 lugar», «Llena» y el punto bajo los días con reserva (lun 30 y mié 2). |
| Detalle de clase | Sin título una vez cargado: solo el control de volver, como en el código; la tarjeta principal nombra la clase. Mantiene la barra de pestañas, como en el código. La instructora va solo con su nombre; el código dibuja además su foto. |
| Aviso semanal en el detalle | Se omite en los estados sin plan, sin clases y con pago pendiente, donde la cuenta no se conoce. |
| Mis reservas | La ventana de cancelación de ejemplo es de 2 h 30, la del estudio (invariante 30): con hoy vie 27 nov a las 09:41, «Cancelas gratis hasta…» es la hora de la clase menos 2 h 30, y solo las clases de hoy que empiezan antes de las 12:11 están dentro de la ventana. Hasta el follow-up 300 los tableros usaban 24 h por error. «Último lugar» y «Clase llena» van como línea con icono en la tarjeta principal, solo en los tableros de ese estado. La fila en lista de espera lleva su etiqueta bajo el texto y su enlace debajo. |
| Avisos breves de dos líneas | Título, detalle y cierre: el aviso breve del sistema lleva una sola frase. |
| Historial | Las filas muestran fecha y hora primero; el código no muestra la hora en esa fila. Los meses van como título de sección con la cuenta a la derecha. |
| Reprogramar | La opción elegida es una fila rellena con su marca; el botón va al final de la lista, no fijo abajo (regla 27); el rechazo va bajo las opciones, como en el código. |
| Tableros partidos | `C03a`, `C04a`, `C05a` y `C05g` juntaban varios estados en una pantalla; ahora hay un tablero por estado. |

### Decisiones del lote 4

| Tema | Decisión |
|---|---|
| Volver | «Inicio» en Elige tu plan, «Elige tu plan» en el detalle y «Detalle del plan» en Pago (el código titula esa pantalla con el nombre del plan). Estado del pago no tiene volver, como en el código. |
| Botón al final de la página | «Pagar Bs …» y «Enviar comprobante» van al final del contenido, no en un pie fijo como en el código (regla 27). |
| Aviso de pocos lugares | Es la tarjeta principal, porque el código le da el tono fuerte; la oferta tranquila es una línea informativa. |
| QR del estudio | Tarjeta horizontal con un bloque de 108 px a la izquierda y la frase y las acciones a la derecha, para que el formulario entre en una pantalla; el código apila un QR de 190 px. Nunca se dibuja un código escaneable. |
| «Ampliar», «Guardar QR» | Enlaces subrayados con icono. |
| Detalle del plan con aviso o rechazo | Se dibuja desplazado más allá de la tarjeta del precio. |
| Tableros partidos | `C08x`, `C09g`, `C10e` y `C10a` juntaban varios estados; ahora hay un tablero por estado. |
| Mi plan | Lleva la barra de pestañas con Inicio activo y volver «Inicio»; Mis facturas y Factura quedan bajo Perfil. El anillo dice «35 de 36» con «clases restantes» al lado; el código dice «35» con «de 36 clases restantes». |
| Tarjeta de congelamiento | El estado va dentro de la línea («En revisión · te avisamos…»), como lo escribe el código, no como etiqueta a la derecha. |
| «¿Retirar tu solicitud?» | «Retirar solicitud» en Destructivo de contorno (regla 22); el código usa un botón sólido. |
| Formulario de congelar largo | Se dibuja desplazado hasta el final, con el calendario cortado arriba bajo el encabezado. |
| Factura | «Descargar» cierra la página, no va en un panel fijo sobre la barra como en el código (regla 27). El PDF es un bloque A4 neutro. |
| Estados vacíos de Mi plan y Mis facturas | Ilustración donde el código usa un icono (tarjeta, recibo), por la regla 24. |
| `C06k` Reprogramar a otro día | Con una ventana de 2 h 30 y hoy a las 09:41, una reserva de otro día no puede estar dentro de la ventana; se dejó como estaba y queda como posible error de inventario. |

### Decisiones del lote 5

| Tema | Decisión |
|---|---|
| Tarjeta de la cita | La hora va primero y en grande, con el día al lado; el código escribe una sola línea «Lun 30 nov · 09:45». «Tu cita · en 3 días» va como etiqueta; el código la escribe como texto. «Cancelar» es un enlace (regla 22); en el código es un botón del mismo peso que «Cambiar fecha». La línea del plazo debajo usa el aviso del sistema, con icono. |
| Cajas de horario | Blancas con borde Arcilla, como en Reservar; el código las pinta rosa suave. |
| Carga | Esqueletos con la forma de la pantalla, como en los lotes anteriores; el código muestra el logo que respira. |
| Mes usado dentro de «¿Otra evaluación?» | Bloque plano dentro de la tarjeta; el código lo dibuja como una tarjeta dentro de otra. |
| «Confirma tu cita» | «Confirmar evaluación» va en el panel blanco fijo abajo, como en el código. Los tableros de error del pago se dibujan desplazados para que el error quede sobre el panel. |
| Mover la cita | Los tableros se dibujan desplazados, desde la línea del plazo, para que el error, los días y los horarios queden sobre la barra. |
| Tarjeta del código | Sin ilustración, porque el botón de copiar va a la derecha; color plano Rosa profundo. |
| «Tus invitadas» | Reemplazada por la decisión 2: `C16s` y `C16h2` la dibujan con sus invitadas (Sofía G., Carla M., Paola V. y Valeria T.). |
| Hoja de compartir (`C16g`) | Solo apps, sin fila de contactos; el enlace se corta después de «/». |
| Límite de las evaluaciones | «3 horas» es la regla propia de las evaluaciones en el backend, no la ventana de 2 h 30 de las clases. |
| Encabezado en tableros desplazados | El título y el volver quedan fijos arriba y solo baja el contenido, como en el código. |
| Errores de campo y de envío | Bajo el campo, en Destructivo y con icono, como en los lotes anteriores (regla 27); el código los escribe en el color del texto y sin icono. |
| «Cerrar sesión» y «Cerrar mi cuenta» | Destructivo de contorno (regla 22); el código llena de Destructivo la confirmación de «Cerrar sesión» y pinta «Cerrar mi cuenta» en rosa. |
| Volver con nombre | «‹ Perfil» con el nombre de la pantalla anterior, como en todo el sistema; el código dibuja solo la flecha. |
| Plan en Perfil | Tarjeta con el anillo, como en `C18`; el código aún lo muestra como una fila. «Por vencer» y «Plan vencido» usan la misma etiqueta. |
| Tipo de comentario | Opciones de 44 px de alto (toque mínimo); el código las hace de 36. |
| «Cerrar mi cuenta» | Los botones van en el panel fijo de abajo, como en el código; los estados del final del formulario se dibujan desplazados. |
| Hoja de estado del código de invitación | Sin icono salvo el check de «Disponible», como en el código: es una línea de estado, no un error de validación. |

### Filas del inventario sin tablero

| Fila | Por qué |
|---|---|
| CP-D-7 | No se puede alcanzar: con una evaluación reservada, su mes siempre cuenta como usado, así que la pantalla muestra el bloque del mes usado y nunca solo «sin horarios». |
| CP-B-44 | Las iniciales de otras asistentes en la próxima reserva no se dibujan: la app deja de mostrarlas (decisión 1). |
| CP-D-12 (en parte) | Los tres próximos horarios del ejemplo cuestan lo mismo, así que no se ve un precio distinto bajo cada caja. |
| CP-D-20 (en parte) | «Preparando foto…» y el porcentaje de subida no existen en «Confirma tu cita» ni en la hoja del comprobante; solo se dibuja «Subiendo comprobante». |

### Decisiones del lote 6 (tablet)

| Tema | Decisión |
|---|---|
| Distribuciones | Siguen al código: `SplitPanels` de 392 en Mis facturas, columna centrada de 560 en Envíanos tu opinión, dos columnas iguales y botón en columna de 480 en Pago, columna de 300 + resto en Reprogramar, cuadrícula de dos tarjetas en Elige tu plan y Mis reservas, hoja a todo el ancho. |
| Botón al final | En Pago y Factura el botón va al final del contenido dentro de la columna del código, no en el panel fijo (regla 27), como en el celular. |
| Encabezado | El volver va sobre el título del sistema; el código pone la flecha al lado de un título de 36. |
| Mis reservas | Reemplazada por la decisión 6: Próximas e Historial lado a lado, sin selector, con «Reservar otra clase»; «Ver todo el historial» abre `07T`. |
| Estado vacío | La tarjeta y el botón ocupan todo el ancho, como los estira el código; es un hueco de diseño, no un error. |
| Perfil en tablet (`18T`) | Queda como la referencia aprobada en el lote 1 (identidad clara, tarjeta del plan con anillo); el código usa la identidad oscura y «Plan actual» como fila. |
| Estados vacíos | Ilustración, como en el celular (regla 24); el código dibuja una tarjeta con un icono chico. |
| Lugares libres en la próxima reserva | Etiqueta al final de la fila de arriba, como en el código, en celular y tablet. |
| Pantallas de acceso en tablet | El logo arriba y la hoja de 560 abajo, como `auth-tablet-sheet`; el título va dentro de la hoja y el volver flota arriba a la izquierda. |
| Historial | Cada fila sigue con la hora (decisión del lote 3); se dibujan los meses hasta la barra. |

### Decisiones de las referencias del equipo

| Tema | Decisión |
|---|---|
| Barra de cinco pestañas | La asistente y la coordinadora tienen cinco pestañas en el código; el sistema dice tres o cuatro y el revisor las marca. Se dibujan las cinco; «Para contactar» lleva columnas desiguales para entrar en una línea. Queda para que la dueña decida si se cambia la regla o la app. |
| Iconos de pestañas | Candado para Caja, reloj para Disponibilidad y globo de texto para Para contactar, tomados del kit. |
| Inicio de la coordinadora | «Buscar clienta» antes de buscar, porque Clientas es su primera pestaña; el código solo muestra el buscador y dos accesos. |
| Botones que el código fija abajo | Van al final del contenido (regla 27): «Reservar para una clienta» en Horario, y los de Caja, Registrar pago y Revisar congelamiento. |
| «Rechazar con un motivo» y «Cancelar evaluación» | Destructivo de contorno y enlace (regla 22). |
| Resultados de Buscar clienta | Teléfono y correo en dos líneas; el código los junta en una sola línea cortada. |
| Perfil | Identidad sobre el fondo, como `C18`; el código usa una tarjeta rosa. Se dibujó el de la instructora, que tiene el menú más largo. |
| Mis pagos | «En curso · Noviembre 2026», que es lo que da el código el 27 de noviembre; el tablero viejo mostraba «Último pago». |
| Caja | Conteo con diferencia («Falta Bs 10»), el estado más completo; el primero que muestra el código es el campo vacío. |
| «Después» de la nutricionista | La cita de otro día empieza con el día («lun 30 nov · 09:00») para que no se lea como de hoy. |
| Tablet | Márgenes de 16 a los lados, como el código del equipo; panel de Clientas de 360 con la ficha al lado; en `E-C02T` la búsqueda es «Lu» para que la ficha elegida sea la de Lucía Fernández. |
| Horario y Mis pagos en tablet (`E-H01T`, `E-M01T`) | A pedido de la dueña, en dos columnas: la lista a la izquierda y el detalle de lo elegido a la derecha, con lo elegido marcado (reglas 31 y 32). El código no tiene esa distribución: Horario estira la columna del celular y sus filas no abren nada (`schedule-screen.tsx:63`, `schedule-class-card.tsx`), y Mis pagos es una columna de 560 que abre la liquidación como otra pantalla (`staff-pay-screen.tsx:107`, `:114`). El detalle de la clase toma las palabras del detalle de la asistente (`assistant-session-detail-screen.tsx`); el del mes, las de la liquidación (`pay-statement-card.tsx`, `pay-group-rows.tsx`). Decisión abierta para el rediseño del código. |
| `E-I01T` (referencia del lote 1) | Sigue mostrando agenda y lista lado a lado; el código da una columna de 560. Queda para que la dueña decida. |

### Decisiones del lote 7

| Tema | Decisión |
|---|---|
| Pantallas sin sesión | Todas con el molde de `E-A14`: logo sobre el fondo y hoja blanca abajo; «Acceso del equipo» solo donde el código lo muestra. |
| Horas a las 09:41 | La próxima clase de la instructora es la de las 11:00 Cadillac; la de las 08:00 ya terminó («Terminó a las 08:50»); la caja cerrada dice «a las 09:32». Se corrigieron así también las referencias `E-I01` y `E-I06`. |
| Sucursal sin ventas en efectivo | Los estados de caja sin efectivo y «Hoy no quedan clases» se dibujan en Norte, porque Achumani tiene 3 ventas en efectivo y clases por delante. |
| Caja cerrada | La diferencia es la tarjeta principal; el código la pinta en un bloque rosa 500. |
| Volver con nombre | «Agenda», «Mi disponibilidad», «Pagos» y «Mat Pilates · 08:00», como en las referencias; el código ya no dibuja el nombre en `BackBar`. |
| Sin conexión | Franja rosa a todo el ancho arriba de la pantalla, sin icono, como el código (`offline-banner.tsx`); el tablero de clientas `C02i3` todavía la dibuja como aviso bajo el encabezado. |
| Botones que el código fija abajo | Al final del contenido (regla 27). |
| Carga | Esqueletos con la forma de la pantalla; el código muestra el logo. |

### Decisiones del lote 8

| Tema | Decisión |
|---|---|
| Pagos por confirmar | Salen del catálogo de planes: Mariana Peña (Paquete de 8 clases, Bs 476), Sofía Guzmán (Trimestral 36 clases, Bs 1.862) y Fabiola Torrez (Paquete de 12 clases, Bs 697), Bs 3.035 en total. Se corrigieron así las referencias `E-D01`, `E-D02a`, `E-D01T` y `E-D02aT`, que tenían montos que no salían de ningún plan. |
| Primer plan | Solo para clientas sin reserva hoy; a las que vienen hoy se les dibuja el plan siguiente («Empieza …»), como exige el código. |
| `E-R12c`, reprogramar sin otra clase ese día | Para que el estado sea posible, solo en este tablero la clase de las 18:00 está llena. |
| `E-K01a`, `E-K03a` | Una quinta clienta (Jimena Rocha) en la lista, con el tercer motivo y el celular incompleto. |
| Horario | La sucursal y la semana van en la misma tarjeta, como en el código. |
| Formularios largos | Se dibujan en dos tableros: el comienzo y el final. |
| Botón activo de la ficha pendiente (`E-C12a`) | «Enviar enlace de verificación» de contorno para que «Registrar pago» sea el único sólido; el código los pinta sólidos a los dos. |

### Decisiones del lote 9

| Tema | Decisión |
|---|---|
| Nombres | La administradora es Patricia Quispe, la coordinadora Ana Méndez y la asistente Lorena Choque; Mónica Salazar y Lorena Gutiérrez son clientas. |
| Filas con varios textos | Un tablero por texto (EP-C-24, EP-C-52, EP-C-74), en lugar de uno solo con un texto de ejemplo. |
| Datos de un solo tablero | Donde el día de ejemplo no puede producir un estado (por ejemplo, nada pendiente en «Hoy», un mes ya pagado, una sucursal más), solo ese tablero cambia sus datos y lo dice en su título. |
| Acciones que terminan algo | «Confirmar rechazo», «Rechazar y avisar a …» y «Sí, cancelar clase» van en Destructivo de contorno (regla 22); el código los pinta sólidos, así que esas pantallas no tienen botón sólido. |
| Pantallas largas | «Revisar pago» se dibuja dos veces: desde arriba y desplazada hasta el final. |
| Identidad en Perfil | Sobre el fondo, como `E-F01` y `C18`; el código usa una tarjeta oscura. |
| Barra de proporciones de la liquidación | «Base» en rosa 200, porque el rosa 50 del código no se ve sobre el fondo. |
| Volver con nombre | El nombre real de la pantalla anterior; el código no lo dibuja en `BackBar`. |

### Decisiones del lote 10 (tablet del equipo)

| Tema | Decisión |
|---|---|
| Lista con detalle donde el código solo estira | Disponibilidad (`E-N05T`, `E-N07T`), Horario de cada rol (`E-H01T2`, `E-H02T`, `E-H03T`), Facturas (`E-D16T`), Fallas (`E-H06T`), Pagos pendientes y Revisar pago (`E-D02T`, `E-D04T`), Congelamientos (`E-D07T`), Cancelar clase (`E-D14T`), Sueldos, Pagar sueldo, su detalle y el QR del personal (`E-D31T` a `E-D36T`), Comentarios (`E-F18T`) y Liquidación (`E-M06T`, `E-M07T`) van en dos columnas con lo elegido marcado (reglas 31 y 32). El código solo estira la vista del celular (o, en la liquidación, la deja en la columna de 560): queda abierto si la app debe cambiar. |
| Filas que comparten tablero | ET-A-37 y 38 (`E-H06T`) y ET-A-52 y 53 (`E-F18T`): la lista con el detalle al lado es a la vez los dos estados, como `E-D16T`. |
| Una columna | Cancelar una clase antes de elegir (`E-D12aT`) y Mis pagos con el último pago (`E-M01dT`, columna de 560): no hay nada que poner al lado. |
| Tarjeta principal del panel | En `E-D02T`, `E-D04T`, `E-D31T` y `E-D32T` la tarjeta principal del panel derecho es blanca, para que cada pantalla tenga una sola. |
| Encabezado sobre el borde | Volver y el título quedan sobre el borde de la página y solo el cuerpo va en la columna centrada (`E-A04T`, `E-C05T`, `E-R03T`, `E-P06T`, `E-I10T`), como en las referencias aprobadas `E-P02T` y `E-D09T`; en el código el encabezado está dentro de la columna. |
| Mi agenda | La tarjeta de la próxima clase va arriba de «Esta semana», como en la referencia aprobada `E-I01`; el código dibuja la semana primero. Unificada (decisión 8): todos los tableros de Mi agenda, también `E-D25` y `E-D25T`, llevan la tarjeta de `E-I01`, sin pastilla ni iniciales. |
| Cargando (`E-A12T`) | Esqueleto con la forma de la pantalla, no el logo de 300 que pide ET-A-5 y que dibuja el código. |
| Android | `E-S01T2` y `E-C05T2` usan el marco de 834 × 1194; la barra de pestañas de Android es una cápsula de 56 pt a 4 pt del área de gestos de 24 pt. El selector de país no tiene encabezado visible: «Elige el país» es solo para lectores de pantalla. |
| Franja «Viendo como…» | 96 pt en tablet (112 en celular), porque la barra de estado del iPad es más baja. |
| Sucursales del equipo | Gabriela Rojas y Camila Rojas trabajan en Achumani y Norte, como muestran Disponibilidad e Historial; «Ver la app como…» y el Perfil ahora lo dicen en celular y en tablet. |
| Pago registrado (`E-P06`, `E-P06T`) | Es de Valentina Arce, la clienta de ese mismo flujo, no de Lorena. |
| Reservas de Lucía | La ficha (`E-C08T`, «Próxima: lun 30 nov · 09:00») y «Reservar para Lucía» (`E-R03T`) son el momento antes de reservar la clase de las 18:00 que muestra `E-R07T`. |
| Mis pagos de Andrea (`E-M01dT`) | Su último pago del mié 18 nov no aparece en Sueldos de la administradora, que la muestra pagada el 2 nov: es la muestra heredada de los tableros de celular del lote 9 y queda por unificar. |

### Estados del inventario que parecen un error del código

| Estado | Qué pasa |
|---|---|
| CP-A-37 y 38, hoja «Revisa tu celular» | Muestra el error del campo apenas se abre, antes de que la clienta escriba nada. |
| «Crea tu cuenta», error del servidor y aviso de espera | Salen arriba del formulario mientras el botón está al final; no se comprobó si el formulario vuelve arriba para mostrarlos. |
| Tarjeta de la próxima clase | El código muestra a la clienta las iniciales de otras asistentes; la app deja de hacerlo (decisión 1). |
| `C04h` lista de espera cerrada | Sigue diciendo «Te avisamos si se libera un lugar» aunque la lista ya cerró. |
| Detalle de clase, aviso semanal | Dice siempre «Te quedan N clases esta semana», también para una clase de otra semana; Reservar dice «Esa semana…». |
| CP-B-30 | El aviso «La clase tiene lugares libres: puedes reservar directamente.» sale sobre un botón que sigue diciendo «Unirme a la lista de espera». |
| CP-B-64, Reprogramar | El título de la lista sigue siendo «Otras clases de hoy» cuando la reserva es de mañana. |
| CP-B-55, Historial | «1 clase desde noviembre» se lee raro, pero es el texto del código. |
| «Clase suelta» en Detalle del plan | `PlanIncludes` dice «1 clases presenciales». Se dibujó el ejemplo sin descuento con «8 clases». |
| QR que no se guardó | El aviso dice «Emma Pilates», no «Emma Pilates Studio». Se dibujó como lo tiene el código. |
| Hoja de datos de factura con NIT no válido | Solo explica bajo el botón; el campo no se marca. |
| `C05c2` cancelar en curso | La hoja de cancelar no tiene estado ocupado en el código: en vuelo se ve igual que `C05c` y «Volver» no se bloquea. |
| CP-C-47 y CP-C-59, «Tu plan vence el…» como motivo | Solo aparece cuando hoy ya pasó el fin del plan, pero entonces el plan llega vencido y no se puede pedir congelamiento; en la pantalla de congelar diría «Solo los planes de 90 días se pueden congelar.». Solo se ve con datos que quedaron en pantalla pasada la medianoche. |
| CP-C-45, «Esta solicitud ya no está en revisión.» | Tras el error se recarga el plan; la solicitud retirada oculta la tarjeta y el error desaparece casi enseguida. Se dibujó el instante antes de recargar. |
| `C11c3` rechazado preparando | El código solo cambia el texto del botón a «Preparando…»; no hay indicador de espera, aunque el inventario lo promete. |
| Tablero viejo `C01b2` | Dibujaba «Revisa el código de referido» junto con errores de campo; el código no puede mostrar las dos cosas a la vez. Se separó en `C01b2c`. |
| CP-D-4, «¿Otra evaluación?» sin plan | Dice «Cuesta Bs 100 con tu plan.» a una clienta que no tiene plan. |
| CP-D-14, evaluación pagada que solo se puede cancelar | Solo la produce un servidor viejo; el actual nunca ofrece «Cancelar» con el pago confirmado. |
| Tableros viejos `C13h` y `C13f` | Ofrecían «Cambiar fecha» con el pago rechazado y «Cancelar» con el pago confirmado; el código no los muestra. |
| «Cambiar contraseña» enviada vacía | Los campos actual y de confirmación usan `min(1)` sin mensaje: bajo «Confirmar contraseña» sale el texto en inglés por defecto de zod y bajo «Contraseña actual» nada. No se dibujó. |
| «Editar perfil», fallo al reenviar o cancelar el cambio de correo | Sale como una línea chica con el mismo estilo que la de éxito. |
| CT-A-4, Envíanos tu opinión en tablet | El inventario dice que no tiene columna en tablet; el código la centra con un ancho máximo de 560. |
| Tableros de Mis reservas | Muestran «Cancelas gratis hasta…» en la tarjeta de la próxima reserva; `NextBookingHero` no lo dibuja. La app lo agrega (decisión 6). |
| Clases que quedan esta semana en el celular | Reservar y Detalle dicen «Te quedan 3 clases esta semana» e Inicio dice 4 para la misma semana; la tablet usa 4. Queda para unificar en el celular. |
| Notificaciones en el celular (`C19`) | Un recordatorio de «Hace 3 horas» dice «Mañana tienes Mat Pilates a las 09:00», una clase del sábado que ningún tablero tiene; en la tablet se cambió por otro texto del código. |
| CT-A-17, Inicio sin próxima clase | El inventario habla de un bloque de próxima clase, pero el código no dibuja nada ahí. |
| CT-A-24, Evaluación sin tarjeta de oferta | Solo pasa cuando fallan los horarios (o con un servidor viejo); se dibujó ese error. |
| Perfil del equipo en tablet | La nota de Face ID dice «de este iPhone» también en un iPad (`biometric-copy.ts`). |
| Referencia `E-I01` | «Ver la lista» no existe en el código; la app lo agrega (decisiones 6 y 8). |
| Lista de la clase que no carga (`E-I05a`) | El código no muestra encabezado ni volver: solo la barra de pestañas permite salir. |
| Recuperar contraseña, error al enviar (`E-A04c`) | Texto suelto sin icono, distinto de los demás errores del formulario. |
| «Hoy no tienes clases» y «Sin equipos registrados» | No ofrecen un paso siguiente (regla 24). |
| Caja cerrada en cero | El resumen usa `formatMoney` («Bs 0») y la hoja de cierre en cero escribe «Bs 0,00». |
| Caja con «Sí hay efectivo en la caja» | Nada vuelve a la vista sin efectivo salvo cambiar de sucursal. |
| Ficha de una clienta sin teléfono | El encabezado dice «Celular incompleto» también cuando no hay teléfono (`client-overview-screen.tsx`). |
| Detalle de clase de una clienta sin plan | El aviso dice «0 clases disponibles». |
| Detalle de clase tras un rechazo | «Se descuenta 1 clase…» sigue bajo el aviso del rechazo. |
| Nueva clienta con un correo ya usado | El error cuenta como dato faltante: «Falta 1 dato para guardar». |
| Factura del pago, el pago cambió mientras tanto | Tras recargar, un pago anulado o sin datos de factura pierde el pie y el error desaparece. |
| QR de cobro del personal sin QR | La fila no lleva flecha, así que el estado «sin subir» casi no se alcanza. |
| Pagar sueldo | «¿Cuánto le pagas?» es solo una etiqueta de accesibilidad, no texto visible. |
| QR de cobro abierto desde «Mis pagos» | `payout-qr-screen.tsx` pasa «Perfil» como pantalla anterior aunque se abra desde la pestaña «Mis pagos». |
| «En curso · puede cambiar» en el total de la liquidación | `approvableOn` siempre llega, así que ese texto no se alcanza; la referencia de tablet `E-M01T` todavía lo muestra. |
| Motivo del problema del QR | Cuando el motivo no termina en punto, el texto queda «…» Sube…» sin punto entre la cita y «Sube». |
| Hoja de confirmación del código de referido del equipo | Dice «amigas», mientras la pantalla del equipo dice «clientas». |
| ET-A-39, Hoy de la administradora en tablet | El inventario dice «mosaicos en una sola fila»; el código los pone en dos filas de dos (`administrator-home-screen.tsx`), y así se dibujó. |
| Inicio de la administradora | La referencia `E-D01` muestra un enlace «Revisar» en la tarjeta del total; en el código toda la tarjeta es el botón. |

## Decisiones de la dueña (2026-12-03)

Los tableros ya las siguen ([follow-up 317](./prompts/followups/317-app-redesign-branch-retry-destructive.md), corregido por [318](./prompts/followups/318-app-redesign-branch-link-pages-rule-22.md)), y la app también.

| # | Tema | Decisión |
|---|---|---|
| 11 | «Reintentar» tras un error de carga | Siempre el botón sólido. |
| 12 | La rama del fondo (regla A) | Solo en las pantallas de inicio: la raíz de cada pestaña en todos sus estados (Perfil lleva la plancha) y las páginas de acceso sin «‹» y sin formulario, salvo iniciar sesión y las hojas de acceso del equipo, que la llevan siempre; sea cual sea el largo del título o si muestran el logo. Nunca en pantallas que se abren encima, formularios ni paneles de la tablet. |
| 13 | Acciones que terminan algo | Rol Destructivo, nunca el sólido: botón de contorno, o el enlace de la fila o la tarjeta de cerrar sesión donde la pantalla los dibuja; siempre piden confirmación (regla 22). |

## Lo que no se pudo verificar

- **Ilustraciones.** De los 24 SVG del designer, solo dos son dibujos vectoriales (la cobra y la plancha sobre el reformer). Los otros 22 envuelven imágenes con la resolución de los mockups, así que el estiramiento lateral, el reformer y las ramas no ganan nitidez respecto de los recortes.
- **Texto ampliado.** Ningún tablero se dibujó con texto al 200 %.
- **Con clientas.** Nada de esto se probó con clientas ni con el equipo.
