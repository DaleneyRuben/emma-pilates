# Cobertura del rediseño de las apps (opción 3)

Qué tablero nuevo cubre cada pantalla y cada estado de la app de clientas y de la app del equipo, en celular y en tablet. La web de administración no entra en este rediseño.

Las cuatro tablas se generan con `node docs/design/redesign/kit/coverage.cjs` y no se editan a mano:

| Superficie | Tabla | Tableros redibujados | Estados del inventario dibujados |
|---|---|---|---|
| Clientas en celular | [`client-phone.md`](./redesign-coverage/client-phone.md) | 8 de 184 | 2 de 265 |
| Equipo en celular | [`staff-phone.md`](./redesign-coverage/staff-phone.md) | 6 de 172 | 1 de 297 |
| Clientas en tablet | [`client-tablet.md`](./redesign-coverage/client-tablet.md) | 5 de 27 | 1 de 32 |
| Equipo en tablet | [`staff-tablet.md`](./redesign-coverage/staff-tablet.md) | 4 de 4 | 0 de 69 |

Los tableros que el lote 1 agregó (C01w, C01w2, C02p, E-A15, E-D02a y los tres de tablet del equipo) ya cuentan en el total de su carpeta. Un tablero «Pendiente» sigue en el estilo anterior hasta que llegue su lote.

## Lotes

| Lote | Qué cubre | Follow-up | Estado |
|---|---|---|---|
| 1 | Sistema del rediseño y pantallas de referencia de las dos apps, en celular y tablet | [296](./prompts/followups/296-app-redesign-system-and-reference-boards.md) | Exportado |
| 2 | Clientas en celular: acceso, Inicio, notificaciones y página de invitación | | Pendiente |
| 3 | Clientas en celular: Reservar, detalle de clase, Mis reservas y Reprogramar | | Pendiente |
| 4 | Clientas en celular: planes, pago, Mi plan, congelar y facturas | | Pendiente |
| 5 | Clientas en celular: evaluaciones, Invita a una amiga, Perfil y cuenta | | Pendiente |
| 6 | Equipo en celular: acceso, instructora, nutricionista, Hoy y caja | | Pendiente |
| 7 | Equipo en celular: clientas, reservas, cobros, Para contactar y Horario | | Pendiente |
| 8 | Equipo en celular: administradora, perfil, notificaciones y pagos | | Pendiente |
| 9 | Clientas en tablet | | Pendiente |
| 10 | Equipo en tablet | | Pendiente |

## Comprobación de nueve preguntas

Cada tablero pasa por las nueve preguntas de `design/system/SYS-rediseno-4-reglas.dc.html` antes de cerrar su lote. Aquí se anotan los que no la pasan y por qué.

| Lote | Tablero | Pregunta | Por qué |
|---|---|---|---|
| 1 | `E-I06` Tomar asistencia · falta marcar | 2 · un botón sólido | El estado dibujado tiene «Guardar asistencia» desactivado, así que no hay botón sólido. Es lo que hace el código mientras falta marcar a alguien. |
| 1 | `C03`, `C05`, `C18`, `E-D01`, `E-D02a`, `E-I01` y sus versiones de tablet `05T`, `18T`, `E-D01T`, `E-I01T` | 2 · un botón sólido | Son pantallas de lista o de menú sin una acción principal en el código: no llevan botón sólido. La regla se lee «uno como máximo»; así lo mide el revisor. |
| 1 | `C02`, `C02p`, `C03`, `C05`, `C18` y sus versiones de tablet | 8 · el texto coincide con el código | Llevan a propósito las palabras de la opción 3 donde difieren del código. Ver «Decisiones abiertas». |
| 1 | Todos | 9 · texto ampliado | No se dibujó ningún tablero con texto ampliado al 200 %; las filas crecen en alto por construcción, pero no está comprobado. |

## Decisiones abiertas

No frenan el trabajo. Las decide la dueña.

### Las tres propuestas que la app no tiene hoy

Se dibujan solo en los tableros de referencia y no se extienden a otras pantallas.

1. **La etiqueta «1 lugar»** (C03 y 03T). Hoy la fila dice «11 de 12» y debajo «Queda 1 lugar».
2. **El punto bajo los días con reserva** en la tira de días de Reservar (C03 y 03T).
3. **«Ver más» en la promoción** (C02p). Hoy la promoción no se puede tocar.

### Donde la opción 3 dice algo distinto del código

Los tableros de referencia siguen a la opción 3 porque es lo que se aprobó. Si se prefiere el texto del código, el cambio es de palabras, no de composición.

| Tablero | Opción 3 (dibujado) | Código de hoy |
|---|---|---|
| C03, 03T Reservar | Lugares libres en palabras: «7 lugares», «Llena» | Lugares ocupados: «4 de 12», con «Quedan 2 lugares» debajo cuando quedan pocos, y «Lleno» |
| C02, 02T Inicio | Anillo «35 de 36» | Cifra «35» con «restantes», sin el total |
| C02, 02T Inicio | Etiqueta «En 3 días» y enlace «Ver mi reserva» en la tarjeta | La tarjeta entera lleva a Mis reservas; muestra «5 de 8 libres» |
| C02, C05 y tablet | Sin iniciales de otras clientas (regla 34) | La tarjeta de la próxima clase muestra hasta cinco iniciales de quienes van |
| C02p Inicio con promociones | Tira compacta con «Promoción · 1 de 3» | Carrusel de tarjetas grandes con puntos, sin contador escrito |
| C05, 05T Mis reservas | «Cancelas gratis hasta…» en la tarjeta de la próxima reserva | Esa frase solo sale en el detalle de la clase |
| C05, 05T Mis reservas | «Reservar otra clase» al final de la lista | Ese botón solo existe en el estado vacío, como «Reservar una clase» |
| C05, 05T Mis reservas | Las reservas siguientes abren su detalle con una flecha | Cada reserva trae su propio enlace «Cancelar reserva» o «Reprogramar» en la lista |
| C18, 18T Perfil | Plan resumido con anillo bajo los datos | Fila «Plan actual» con la etiqueta «Activo» dentro del grupo «Tu plan» |
| C18 Perfil | «3 sin leer» como etiqueta | Texto en negrita, sin forma de etiqueta |
| 02T Inicio en tablet | Lista «Tus próximas clases» | No existe; en su lugar van el botón, las promociones y los accesos |
| 05T Mis reservas en tablet | Próximas e Historial lado a lado, sin selector | Selector «Próximas / Historial» en la fila del título y las reservas en dos columnas |
| C05, 05T Mis reservas | Rótulo «Después» sobre las reservas siguientes | No hay rótulo; las reservas van una tras otra |
| 05T Mis reservas en tablet | Etiquetas «Asististe» y «Cancelada» y enlace «Ver todo el historial» en la columna Historial | El historial es la otra opción del selector; sus textos se dibujan con el código en el lote 3 |
| 03T Reservar en tablet | «1 lugar» en la lista y «1 de 8 libres» en el detalle | El detalle usa las palabras del código; la lista, las de la opción 3 |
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
| Botón desactivado | Contorno punteado, con el motivo escrito al lado. |
| Inicio de sesión | Sin encabezado del sistema: el logo ocupa su lugar. |
| Barra de pestañas en tablet | Flotante y centrada, de 460 px, igual que en celular. El código de clientas usa hoy una barra blanca a todo el ancho con el icono al lado del texto. |
| Encabezado del Inicio del equipo | Cápsula con el rol (y la fecha en la instructora), la campana junto al título y sin avatar, como en el código. El Inicio de clientas lleva la fecha, la campana y el avatar. La regla 1 pide campana y avatar en el Inicio de cada app. |
| Etiqueta de estado | Rectángulo redondeado chico, distinto de la píldora de filtros y botones, para que no parezca tocable. Las que piden atención («1 lugar», «3 sin leer») usan el mismo relleno rosa profundo que «seleccionado». |
| Degradado de la tarjeta principal | Empieza en #9C6864, un tono entre Palo de rosa y Rosa profundo que no está en la escala. Ningún texto se apoya en ese extremo. |
| Roles con cinco pestañas (asistente, coordinadora) | La misma barra con cinco pestañas. El revisor acepta de tres a cuatro; se ajusta cuando se dibujen en el lote 6. |

### Estados del inventario que parecen un error del código

Ninguno todavía; se anotan al dibujar cada lote.

## Lo que no se pudo verificar

- **Ilustraciones.** De los 24 SVG del designer, solo dos son dibujos vectoriales (la cobra y la plancha sobre el reformer). Los otros 22 envuelven imágenes con la resolución de los mockups, así que el estiramiento lateral, el reformer y las ramas no ganan nitidez respecto de los recortes.
- **Texto ampliado.** Ningún tablero se dibujó con texto al 200 %.
- **Con clientas.** Nada de esto se probó con clientas ni con el equipo.
