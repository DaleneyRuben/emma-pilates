# Follow-up 345: the admin web in the Brand Book, preparation and questions

Targets: every board of `design/web/`, exported on 2026-12-22 (section 6). It began as the preparation of the redesign of every board in `design/web/` (AFT-006, AFT-033).

Written 2026-12-22. The owner approved «opción 3» for the admin web on 2026-12-02 ([310](./310-web-redesign-shell-access-home.md)), before the Brand Book. She then approved the Brand Book look of release 1.7.0 for both apps ([344j](./344j-brand-book-1-7-0-table-of-changes.md) to [344q](./344q-brand-book-convert-every-board.md)). The web now takes that look. She wants every doubt answered **before** anything is drawn.

**Answered 2026-12-22: «todas las recomendadas».** Option A in all eight questions (section 4). The sample screens of section 5 were drawn first.

**Approved 2026-12-22:** «apruebo con esos 3 ajustes, y que pase el resto de la web a este diseño». The three adjustments:

1. Every selector («Este mes / Últimos 3 meses…», «Reporte / Finanzas», and the same piece on the phone) has the rose outline the Horario panel already had.
2. The chart of Informes takes the full width of its card, with one month and with several.
3. «Cerrar sesión» in the account menu is red #A04640, as in the apps.

She was also told that «1 lugar» is a filled tag that stands out more than «Llena», as in the apps, and kept it.

**The whole web approved 2026-12-22:** «sí, apruebo la web con esos tres detalles», after she saw 24 screens on the computer and the phone. The three details are applied in every board and described in section 6, «The three details of the approval».

**Scope: only the look changes.** Layout, copy and behaviour stay as «opción 3» approved them, except where her answers below or a fault listed here say otherwise.

**The web design is closed (2026-12-22).** She also approved the client list with every column, the client's file beside the list, the phrase of «Para contactar» and «Por vencer» at 3 days. The code comes next.

## 1. Inventory

### Summary

- `design/web/` holds **1,173 boards**: 589 for the laptop (1440) and 584 for the phone (390, `…-cel`).
- [`redesign-coverage/web.md`](../../redesign-coverage/web.md) maps the 349 states of the November and December inventories to a board each, 349 of 349. Its board count (1,156) is older than the boards added by 333, 338b and 339.
- The boards called W1–W6 are the six of [333](./333-web-usability-boards.md). They are a small part of the approved set.
- For this follow-up, every Spanish text in `apps/admin-web/src` was searched for in the boards, and every change to the web since 2026-12-05 was read. The differences are under «What is missing» and «Boards that are out of date».

### Every page, with its panels, dialogs and states

«A» is the Administrator, «C» the Coordinator. «Boards» counts laptop and phone together.

| Page | Route | Role | Panels, dialogs and states with an approved board | Boards | Family |
|---|---|---|---|---|---|
| Iniciar sesión | `/iniciar-sesion` | all | errors, wrong password, wait, untrusted address, failure, session ended, account active, password updated | 18 | `RW-acceso-login*` |
| Recuperar contraseña | `/recuperar-contrasena` | all | invalid e-mail, sent, wait, failure | 10 | `RW-acceso-recuperar*` |
| Crear contraseña | `/crear-contrasena` | all | invitation, recovery, checking, errors, expired, deleted, invalid, failure | 20 | `RW-acceso-crear*` |
| Confirmar correo | `/confirmar-correo` | all | confirming, confirmed, expired, invalid, e-mail in use, failure | 12 | `RW-acceso-confirmar*` |
| Sin conexión | any | all | no connection at start | 2 | `RW-acceso-sin-conexion*` |
| Frame of every page | any | A, C | side menu, phone «Más» for each role, client search, branch selector, account, change password, «¿Cerrar sesión?», loading, 404, page error, no access, skip link | 49 | `RW-marco*` |
| Inicio | `/` | A, C | day with and without classes, «Cobrado hoy», «Por resolver», recommendations, Coordinator's view; loading, empty and error of each card | 32 | `RW-inicio*` |
| Horario · Clases | `/horario` | A, C | week, folded hours and full day, class panel (Reservas, Editar, Serie semanal), Nueva clase, book a client, past and cancelled classes; dialogs to remove, cancel, pause and end; notices, errors, empty, no branches | 119 | `RW-horario*` |
| Horario · Nutrición | `/horario/nutricion` | A, C | list, filter, empty, error, no branches, nobody with a schedule | 12 | `RW-horario-nutricion*` |
| Clientas · Todas | `/clientas` | A, C | filters with «Avísame», the client's file and its four tabs, edit, correct the channel, resend the link, return a class, close the account, closed accounts, export | 120 | `RW-clientas*` |
| Clientas · Para contactar | `/clientas/para-contactar` | A, C | list, marked, errors, empty | 10 | `RW-clientas-contactar*` |
| Clientas · Congelamientos | `/clientas/congelamientos` | A, C | pending, decided, empty, error; the review and the rejection are in `RW-clientas-revisar-*` and `-rechazar-*` | 12 | `RW-clientas-congelamientos*` |
| Promociones · Carrusel | `/promociones` | A, C | list, drag, keyboard, editor in each state, image, publish, delete, errors | 57 | `RW-promos*` |
| Promociones · Clases de campaña | `/promociones/clases-de-campana` | A | list, new, errors, confirmation, given, empty | 26 | `RW-campana*` |
| Promociones · Referidos | `/promociones/referidos` | A, C | list, empty, no results, error | 10 | `RW-referidos*` |
| Comentarios | `/comentarios` | A, C | list, filters, comment panel, saved, errors, empty | 24 | `RW-comentarios*` |
| Dinero · Pagos | `/dinero/pagos` | A | review, confirm, reject, receipt, history table, row menu, invoice in each state, void a sale, export | 83 | `RW-pagos*` |
| Dinero · Caja | `/dinero/caja` | A | list, adjusted, loading, empty, error, no branches | 12 | `RW-caja*` |
| Dinero · Sueldos · Personal and Otro período | `/dinero/sueldos` | A | each person by her period, pay, payout QR, receipt, approve, recalculate, waiting for attendance, dates | 89 | `RW-sueldos*` |
| Dinero · Sueldos · Pagados | `/dinero/sueldos/pagados` | A | table, loading, empty, error, payment registered; register and edit are in `RW-sueldos-registrar*` and `-editar*` | 10 | `RW-sueldos-pagados*` |
| Dinero · Gastos | `/dinero/gastos` | A | month, new, edit, delete, deleted ones, categories, errors | 54 | `RW-gastos*` |
| Estudio · Personal | `/estudio/personal` | A, C | list, new member, file by role, photo, salary, pay period, code, branches, e-mail change, invitation, deactivate | 94 | `RW-personal*` |
| Estudio · Insumos · Stock | `/estudio/insumos` | A, C | list, new, edit, archive, withdraw, restock, low stock | 42 | `RW-insumos*` |
| Estudio · Insumos · Movimientos | `/estudio/insumos/retiros` | A, C | table, loading, empty, error, no branches | 10 | `RW-insumos-movimientos*` |
| Estudio · Equipos | `/estudio/equipos` | A, C | faults, units, quantity, damage, write-off, resolve, new type, edit type | 64 | `RW-equipos*` |
| Informes · El mes | `/informes` | A, C | figures, recommendations, chart, month report, question, recalculate, Coordinator's view | 34 | `RW-informes*` |
| Informes · Dinero | `/informes/dinero` | A | Reporte (22) and Finanzas (10), dates, branch, voided sales, budget | 32 | `RW-informes-dinero*`, `-finanzas*` |
| Informes · Simulador | `/informes/simulador` | A | form with result, error, no permission | 6 | `RW-informes-simulador*` |
| Ajustes · Tipos de clase | `/ajustes/tipos-de-clase` | A | list, new, edit, archive, errors | 26 | `RW-ajustes-tipo*` |
| Ajustes · Planes | `/ajustes/planes` | A | list with «Recomendado» and tag, new, edit, hide, errors | 23 | `RW-ajustes-plan*` |
| Ajustes · Sucursales | `/ajustes/sucursales` | A | list, new, edit, Maps link and WhatsApp, archive, errors | 26 | `RW-ajustes-sucursal*` |
| Ajustes · Reglas del estudio | `/ajustes/reglas-del-estudio` | A, C | form, fixed rules, saved, conflict, errors, Coordinator's view | 17 | `RW-ajustes-reglas*` |
| Ajustes · QR del estudio | `/ajustes/qr-del-estudio` | A | QR, large, upload, errors, test QR, loading | 18 | `RW-ajustes-qr*` |

### What the web gained after the boards were first drawn

All of it is merged in `main` (PR #458, 2026-12-18). The redesign must keep it.

| Item | What the web does today | Board |
|---|---|---|
| AFT-055 | A plan's recommended classes and tag; a branch's Maps link and up to five WhatsApp numbers | Laptop only (333) |
| AFT-056 | Folded hours, «Ir a Sucursales», the new fixed rules | Yes; the fixed rules on laptop only |
| AFT-026 to AFT-030 | Pay period per trainer, Sueldos by period, waiting for attendance | Yes (339) |
| 338b | «Avísame» filter in Clientas with who asked and when | Yes |
| 337i | A blocked state says why once, in one neutral line, with one next step | Yes |

### What is missing: states with no approved board

All drawn in the full conversion (section 6). What was missing:

1. Phone twins of the six boards of 333.
2. **Nuevo plan** and **Nueva sucursal** with the new fields. Their boards draw the old form.
3. The errors of those fields: a number without its country code, a repeated number, a link that does not start with `https://`; and «Hasta 5 números.».
4. The **calendar** that opens from a date field, and the **country list** of a phone field (search, «Todos los países», «No encontramos ese país.»). Neither has ever had a web board.
5. The empty «Avísame» filter («Ninguna clienta pidió aviso de la preventa.»).
6. Sueldos: the refusal to approve while attendance is missing, and the tag «Asistencia en revisión».
7. Personal: the pay period that cannot be read, and the one that cannot be saved; the salary and the personal code that cannot be read.
8. A receipt that is no longer available («El comprobante ya no está disponible.»).
9. «Celular incompleto», in Clientas, the client's file and «Avísame».
10. The row menu of Pagos on the phone: `RW-pagos-menu-cel` does not draw it.

Other texts without a board of their own are variants of a drawn message (another reason in the same red notice, a singular, a screen-reader label). They need no board.

### Boards that are out of date

All corrected in the full conversion. None of these was a question for the owner.

| Boards | Fault | Correction |
|---|---|---|
| 13 laptop tables: `RW-pagos-todos`, `-menu`, `-menu-revisar`, `-anular`, `-anular-rechazo`, `-exportar-error`; `RW-caja`, `-ajustada`; `RW-insumos-movimientos`; `RW-sueldos-personal`, `-personal-pagado`, `-personal-sin-comprobante`, `-comprobante` | A drawing error leaves cells empty, such as the whole «Estado» column | The tags the web shows today |
| 18 more boards of Pagos: the 13 laptop `RW-pagos-factura*`, and on the phone `RW-pagos-todos`, `-menu`, `-anular`, `-anular-rechazo`, `-exportar-error` | The same drawing error: some «Confirmado» tags have no outline | The outlined tag |
| 13 boards of Planes that say «Tope semanal» or «Sin tope» | There is no weekly limit since 2026-12-05 | The fields of 333 |
| 12 boards of Reglas del estudio | They lack «Clases por semana» and the late-cancellation wording | The rows of `RW-ajustes-reglas-sin-tope` |
| `RW-sueldos-personal*` | One row per month, before the pay periods | `RW-sueldos-por-periodo` governs |
| `RW-horario` family | «cancelada · mínimo» does not fit in its block | Room for its lines |
| `RW-informes`, `RW-informes-dinero` | The month under the chart is cut by the card's edge | Room for the label |
| `RW-inicio` | «Ver horario ›» is drawn over the illustration | The link at the card's foot, clear of it |

The code faults in [`web-inventory-2026-12.md`](../../web-inventory-2026-12.md) section 5 (length messages in English, «Gestionar sucursales» shown to the Coordinator) still wait for the implementation.

## 2. Equivalence table

«Antes» is what the «opción 3» boards draw. «Origen» says where the new value comes from:

- **344j**: a role of the approved app table, taken as it is.
- **344l**, **344n**, **344o**, **344p**, **344q**: her later decisions.
- **Tarjetas cerradas**: the last correction of the closed cards, in commits `8ca988476`, `66571e0f4`, `63e8548ea` and `f975ae121`. It is newer than 344q, whose text still says that promotions are flat. On the laptop it reaches further: lists, tables, data pairs and the detail column are closed cards too, because an open side looks unfinished at that width. On the phone they stay flat, as in the apps.
- **Derivado**: the web piece has no twin in the apps, so it takes the nearest approved role. She sees each one on the sample boards.
- **P1**, **P2**…: her answer to that question in section 4.

### Fondos y superficies

| Rol en la web | Antes | Brand Book | Origen |
|---|---|---|---|
| Fondo | #FEF6F2, manchas #E7CCBF | Marfil #FAF7F2; mancha arriba a la derecha Rosa empolvado, abajo a la izquierda Arena | 344j |
| Ramita | #CDA697, en todas las páginas | #C8A09D; solo en Inicio y Acceso | 344j, P3 |
| Menú lateral | Tarjeta #FFFBFB flotante, radio 26, sombra | Tarjeta cerrada #FFFDFA, línea 1 px #DABDB8, radio 20, sin sombra | P1 |
| Lista de filas | Tarjeta #FFFBFB con borde y sombra | Laptop, panel, diálogo y hoja: tarjeta cerrada #FFFDFA, línea 1 px #DABDB8, radio 20, sin sombra, líneas #DABDB8 entre filas. Celular: sin caja, sobre Marfil, líneas arriba, abajo y entre filas | Laptop, tarjetas cerradas; celular, 344j, 344p |
| Tabla (laptop) | Tarjeta #FFFBFB, líneas #F9E7DF | Tarjeta cerrada, como la lista en la laptop | Tarjetas cerradas |
| Panel de detalle al lado | Tarjeta #FFFBFB, radio 26, sombra | Tarjeta cerrada #FFFDFA, línea 1 px #DABDB8, radio 20, sin sombra. En la tablet de las apps es una columna plana | Tarjetas cerradas |
| Cifras de resumen («Por resolver», Clientas, Sueldos, Informes) | Tarjeta con sombra | **Tarjeta cerrada** #FFFDFA, línea 1 px #DABDB8 en los cuatro lados, radio 20, sin sombra; nunca una fila plana | Tarjetas cerradas |
| Tarjetas en cuadrícula (recomendaciones), promociones y plan de la clienta | Tarjeta con sombra | Tarjeta cerrada, igual que las cifras; también en la fila que se desliza | Tarjetas cerradas |
| Bloque de formulario (Reglas del estudio) | Tarjeta con sombra | Laptop: tarjeta cerrada con su título. Celular: sección plana con su título y sus líneas | Tarjetas cerradas; celular, derivado de «Tarjeta blanca» |
| Tarjeta principal (la clase del día, «Monto a verificar») | #93615D con degradado y sombra, texto blanco | Rosa empolvado #DABDB8 plano, radio 24, sin sombra; texto, iconos, enlaces e ilustración en rosa cacao #6A4643 | 344j, 344l |
| Cifra destacada (Ocupación, Entró, Ingresos en caja) | #93615D, texto blanco | Rosa empolvado #DABDB8 plano, texto rosa cacao | Derivado de la tarjeta principal |
| Piezas dentro de una tarjeta rosa | Etiquetas y botones blancos | **Nada blanco**: etiqueta como texto cacao en mayúsculas | 344n |
| Botones de una tarjeta rosa | Dentro | **Debajo** de la tarjeta; dentro solo quedan enlaces con flecha «›» | 344p |
| Panel lateral, diálogo, hoja | #FFFBFB, radio 26 / 24 / 28, sombra | #FFFDFA, mismo radio, sin sombra, sobre el velo | 344j |
| Tarjeta dentro de un panel lateral | #FFFBFB con borde | Caja cerrada #FFFDFA, línea #DABDB8, radio 20 | 344q |
| Calendario y lista de países | Sin diseño | Los de las apps (`12Ti-congelar-plan`, `C01b9`) | Apps aprobadas |
| Menú que se abre (sucursal, cuenta, buscar, opciones) | #FFFBFB con sombra | #FFFDFA, línea 1 px #DABDB8, sin sombra; opción elegida en Rosa profundo con texto #FFFDFA | Derivado de «Hoja» y «Elegido» |
| Velo | rgba(147,97,93,.5) | rgba(74,74,74,.5) | 344j |
| Comprobante ampliado | Laptop: velo rgba(60,40,38,.72). Celular: .92, con barra #93615D arriba | Laptop: velo rgba(74,74,74,.8), más oscuro que el normal para que el pie se lea; pie y × en #FFFDFA. Celular: el visor claro a pantalla completa de la factura en la app del personal en tablet (`E-D29T`, 341a) | Derivado: laptop, del velo; celular, de ese visor |
| Barra de pestañas (celular) | #FFFBFB, disco activo #93615D | #FFFDFA, borde #EFE1DD; activa sin disco, icono y texto Rosa profundo; la única sombra | 344j |

### Texto

| Rol en la web | Antes | Brand Book | Origen |
|---|---|---|---|
| Color de todo texto | #93615D | Plomo cálido #4A4A4A; sobre Rosa empolvado, rosa cacao #6A4643 | 344j, 344l |
| Título de página y saludo | Lora 30 | Oranienbaum 34 | 344j |
| Cifra grande | Lora 34 | Oranienbaum 38 | 344j |
| Cifra y título de sección | Lora 24 | Crimson Pro SemiBold 26 | 344j |
| Título de panel, diálogo y bloque | Lora 22 | Crimson Pro SemiBold 24 | 344j |
| Título de lista, mes, semana, número de día | Lora 18 | Crimson Pro SemiBold 20 | 344j |
| Hora en una lista (Inicio, Horario en el celular) | Lora 18 | Crimson Pro SemiBold 22 | 344j |
| Nombre de día en la tira de días (celular) | Work Sans Bold 12 | Fira Sans SemiBold 12 | 344j |
| Monto en una fila o tabla | Lora 18 a 20 | Crimson Pro SemiBold 20 | Derivado de «Título de lista» |
| Nombre «Emma Pilates Studio» en el menú | Lora 20 | Crimson Pro SemiBold 20 | Derivado; sigue siendo texto, no el logo |
| Título de fila | Work Sans SemiBold 16 | Fira Sans Medium 16 | 344j |
| Cuerpo | Work Sans 15 | Fira Sans Regular 15 | 344j |
| Compacto y dato fuerte | Work Sans 14, Regular y SemiBold | Fira Sans 14, Regular y Medium | 344j |
| Secundario | Work Sans 13 | Fira Sans Regular 14 | 344j |
| Etiqueta en mayúsculas | Work Sans Bold 12 | Fira Sans SemiBold 14 | 344j |
| Encabezado de columna | Work Sans Bold 11, mayúsculas | Fira Sans SemiBold 12, mayúsculas; el tamaño de una pastilla, para que quepa en la columna | Derivado |
| Hora en un bloque del horario | Work Sans SemiBold 14 | Fira Sans SemiBold 14; no la Crimson 22 de las listas, porque el bloque mide 78 px | Derivado |
| Ejemplo en un campo vacío | Work Sans | Fira Sans Italic 15, Plomo | 344j |

### Acciones

| Rol en la web | Antes | Brand Book | Origen |
|---|---|---|---|
| Botón principal, celular | #93615D, Bold 16, sombra | Rosa profundo #93615D, texto #FFFFFF Fira Sans Bold 19, alto 52, sin sombra | 344j |
| Botón principal, laptop | Alto 44, Bold 14 | Rosa profundo, texto #FFFFFF Fira Sans Bold 16, alto 44 | P2 |
| Botón con borde, celular | Borde 1,5 px #93615D, texto #93615D | Borde 1,5 px Plomo, texto Plomo Fira Sans SemiBold 16 | 344j |
| Botón con borde, laptop | Alto 44, Bold 14 | El mismo, SemiBold 15, alto 44 | P2 |
| Botón chico con borde («Exportar CSV», «Hoy», «Siguiente») | Borde #CDA697, sombra | #FFFDFA, borde 1 px #C8A09D, texto Plomo SemiBold 14 | 344j |
| Enlace («Ver pagos», «Descartar», «Ver en grande») | Bold 14 o 13, **subrayado** | Rosa profundo Fira Sans SemiBold 14, **sin subrayado**, área de 44 px | 344j |
| Enlace en una tarjeta rosa | Blanco | Rosa cacao, con flecha «›» | 344l |
| Acción que termina algo, como botón («Rechazar», «Cerrar cuenta») | Texto y borde #A04640 | #A04640, texto y borde, sobre #FFFDFA | 344j |
| «Cerrar sesión» en el menú de cuenta | Rosa #93615D | Icono y texto #A04640 | Su ajuste 3 |
| Acción que termina algo, como enlace («Quitar», «Dar de baja») | #A04640 subrayado | #A04640 sin subrayado | 344j |
| Deshabilitado | Botón claro con contorno de guiones #CDA697; la flecha de mes en Informes, al 40 % | El botón nuevo al 40 %, con su motivo; los guiones quedan solo para lo cancelado y lo plegado | 344j (pregunta 10) |
| Botón redondo de flecha (semana, mes) | #FFFBFB con sombra | #FFFDFA, borde 1 px #C8A09D, icono Plomo, sin sombra | Derivado del botón chico |
| Botón redondo de volver (celular) | #FFFBFB con sombra | #FFFDFA, sin borde ni sombra, icono Plomo | Apps aprobadas |
| Cerrar (×) | Rosa #93615D | Plomo al 70 %, icono de 22 en un área de 44; en el visor del celular, Plomo como en `E-D29T` | 344j |
| Bloque «Comprobante» (Revisar pago) | Tarjeta con el título y la imagen dentro | El título sale de la tarjeta, como los demás del panel, y queda una sola tarjeta | Tarjetas cerradas |

### Selección, estados y piezas

| Rol en la web | Antes | Brand Book | Origen |
|---|---|---|---|
| Página abierta en el menú | Relleno #93615D | Rosa profundo #93615D, texto #FFFDFA | P1 |
| Pestañas y vistas (Personal / Pagados) | Píldora blanca con sombra, elegida #93615D | El selector de las apps (`08Tr-elige-tu-plan-renovar`): #FFFDFA, radio 999, línea 1 px #DABDB8 en todas partes, sin sombra; elegida Rosa profundo, Fira Sans SemiBold 14 | Apps aprobadas; la línea, su ajuste 1 |
| Filtros | Borde #CDA697 | #FFFDFA, borde #C8A09D, Plomo SemiBold 12; elegido Rosa profundo | 344j |
| Fila elegida | Relleno #93615D | Rosa profundo, texto #FFFDFA, radio 16, relleno 12 × 16; su etiqueta va como texto claro, sin caja | 344j, 344q |
| Clase en la semana | #FFFBFB, borde #E7CCBF, sombra | #FFFDFA, borde 1 px #C8A09D, sin sombra; abierta en Rosa profundo | Derivado de «Chip» |
| Clase cancelada, horas plegadas | Línea de guiones rosa, fondo #FEF6F2 | Guiones #C8A09D sobre Marfil, texto Plomo | Derivado |
| Líneas de la semana y día sin clases | Líneas #F9E7DF; el domingo, #F9E7DF al 35 % | Líneas #EFE1DD; día sin clases, #EFE1DD al 35 % | Derivado |
| Falta de equipos en una clase | Punto #A04640 | Igual | Derivado |
| Etiqueta sólida («Por revisar», «Activa») | #93615D | Rosa profundo, texto #FFFDFA SemiBold 12 | 344j |
| Etiqueta «Llena» | Sólida #93615D | Con borde #C8A09D, texto Plomo, como en las apps | 344j |
| «1 lugar» en una clase | Texto, como «3 lugares» | Etiqueta sólida Rosa profundo, como en las apps | 344j |
| Etiqueta roja con borde («Rechazado») | Borde y texto #A04640 | Igual, sobre #FFFDFA | Derivado de la acción en rojo |
| Etiqueta con borde («Confirmado», «Borrador») | Borde #CDA697 | #FFFDFA, borde #C8A09D, texto Plomo | 344j |
| Contador del menú | #93615D, blanco | Rosa profundo, texto #FFFDFA; sobre la página abierta, #FFFDFA con número Rosa profundo | 344j; el segundo, derivado |
| Iniciales | #93615D, letras blancas | #EFE1DD, letras Plomo SemiBold 14; sobre una tarjeta rosa, letras cacao | 344j, 344o |
| Disco de icono | #F9E7DF | #EFE1DD, icono Plomo | 344j |
| Anillo del disco de una fila | #E7CCBF | #DABDB8, 1 px por dentro | 344j |
| Asa de la hoja (celular) | #DAB9AB | Arena #D8C9BB | 344j |
| Opción para marcar (redonda o cuadrada) | Caja con borde #CDA697, marca con contorno #B78380 | Contorno Plomo; marcada en Rosa profundo | Derivado de «Campo» y «Elegido» |
| Selector cerrado (sucursal, mes, estado) | #FFFBFB, borde o sombra | #FFFDFA, borde 1 px #C8A09D, texto Plomo, sin sombra | Derivado del botón chico |
| Datos en pares (nombre y valor) | Letra y líneas rosa | Texto Plomo, líneas #DABDB8; cerrados o planos como la lista | Derivado de la lista |
| Vacío y error de página, con ilustración | Tarjeta #FFFBFB | Sin caja, sobre Marfil; ilustración, título Crimson 24, texto Plomo y un solo botón | Derivado |
| Zona para soltar un archivo | Guiones rosa | Guiones #C8A09D sobre #FFFDFA, texto Plomo | Derivado |
| Superficies suaves (simulador, QR) | #F9F4F2 | #EFE1DD; el QR, siempre sobre blanco | Derivado |
| Campo, y buscador de una lista | Borde #CDA697 | #FFFDFA, borde 1 px Plomo, radio 14 | 344j |
| Campo activo | Borde 2 px #93615D | Borde 2 px Rosa profundo | Derivado de «Campo» |
| «Buscar una clienta», arriba | Píldora #FFFBFB con sombra, sin borde | Sigue en píldora: #FFFDFA, borde 1 px #C8A09D, sin sombra | Derivado del botón chico |
| Campo con error | Borde y texto #A04640 | Igual, en Fira Sans | 344j |
| Aviso de error | Texto #A04640 | #FFFDFA con borde y texto #A04640 | 344j |
| Aviso neutro (estado bloqueado) | #FFFBFB, texto rosa | #FFFDFA, texto Plomo; una línea y un solo paso siguiente (337i) | 344j |
| Aviso breve | #93615D, sombra | Rosa profundo, texto #FFFDFA, sin sombra | 344j |
| Cargando | #E7CCBF | #EFE1DD; en el lugar de la tarjeta principal, #DABDB8 con barras #EFE1DD | 344j |
| Anillo del plan | Pista #F9E7DF | Arco Rosa profundo, pista #EFE1DD | 344j |
| Gráfico | #93615D y #DAB9AB; una serie en #B78380 | Rosa profundo y Rosa empolvado, con el monto escrito; una serie, Rosa profundo | Los colores, 344j; una serie y el monto en cada barra, derivado; el ancho completo de la tarjeta, su ajuste 2 |
| Logo en Acceso | Letras verde oliva | El logo del Brand Book, letras Plomo | Brand Book |

### Contrast

WCAG AA asks 4.5:1 for text and 3:1 for large text and the outline of a control.

| Pair | Ratio | Use |
|---|---|---|
| Plomo on Marfil / #FFFDFA / #EFE1DD | 8.29 / 8.73 / 6.96 | All text, initials, icons |
| Plomo on the darkest part of the corner | about 5.2 | Branch name over the corner |
| Cacao on #DABDB8 / #EFE1DD | 4.65 / 6.41 | Rose cards |
| Rosa profundo on Marfil / #FFFDFA | 4.78 / 5.03 | Links |
| White / #FFFDFA on Rosa profundo | 5.11 / 5.03 | Buttons, selected items, tags |
| #A04640 on #FFFDFA / Marfil / #EFE1DD | 6.00 / 5.70 / 4.79 | Errors, ending actions |
| Plomo outline of a field on #FFFDFA | 8.73 | Fields |
| #FFFDFA on the veil of the enlarged receipt (.8) | 5.12 | Its caption; at .7 it was 3.99 |

**Pairs that fail and must never be drawn:**

- **Rosa profundo on #DABDB8** (2.91) and **#A04640 on #DABDB8** (3.47). On a rose card everything is cacao.
- **Rosa profundo on #EFE1DD** (4.01). No link and no pink text on a soft fill.
- **Rosa profundo over the rose corner** (3.1 to 3.8). The web has actions there, such as «Otro período». They become small outlined buttons with Plomo text on #FFFDFA.
- **Rosa profundo over the sand corner** (3.78). The same answer: on the phone, a link at the foot of a form, such as «Ocultar en la app», is a small outlined button.
- **Plomo on Rosa profundo** (1.73). Text on a selected row is always light.

The outlines #C8A09D (2.2) and #DABDB8 (1.6 to 1.7) are below 3:1, as in the approved apps. They are never the only sign of a control: its text or icon carries it.

## 3. The four details that needed SQL

**All four already have a field in today's web** (AFT-055, PR #458, merged 2026-12-18). The backlog's AFT-006 text is older. The SQL runbook is now only a fallback. The redesign keeps the fields; it does not need to invent them.

| Detail | Field today | Approved board | Still to draw |
|---|---|---|---|
| Recommended classes per week | Ajustes › Planes: «Clases recomendadas por semana (opcional)», 1 to 7 or none, and the «Recomendado» column | `RW-ajustes-plan-editar-recomendacion`, `RW-ajustes-planes-recomendacion` | Phone; Nuevo plan |
| Plan tag | Ajustes › Planes: «Etiqueta (opcional)», up to 20 characters, with a preview and a soft hint | the same, and `RW-ajustes-plan-etiqueta-repetida` | Phone; Nuevo plan |
| Branch Maps link | Ajustes › Sucursales: «Link de Google Maps» | `RW-ajustes-sucursal-editar-contacto` | Phone; Nueva sucursal; its error |
| WhatsApp numbers | Ajustes › Sucursales: up to five, each with an optional label | `RW-ajustes-sucursal-dos-numeros` | Phone; Nueva sucursal; its errors; the limit of five |

Whether that version is already in production was not checked here.

## 4. Questions for the owner

Eight questions, in Spanish as they were sent. **She answered «todas las recomendadas» on 2026-12-22: option A in all eight.** P3 replaces what she approved on 2 December (the leaf on every page), and P5 replaces the «Volver» she had approved in the notice of an account that cannot be closed yet.

**P1. ¿Cómo quieres el menú de la izquierda, en la computadora?**
Es la columna con Inicio, Horario, Clientas… Las apps no tienen ese menú, así que lo aprobado no dice cómo pintarlo. Se ve en todas las páginas.
- **A (recomendada):** una tarjeta clara con una línea rosa alrededor, sin sombra, y la página abierta rellena en rosa profundo con letra blanca. Se nota enseguida dónde estás.
- **B:** sin tarjeta, solo una línea que lo separa, y la página abierta con letra rosa, sin relleno, como la barra de abajo de las apps.

**P2. ¿Los botones de la computadora pueden ser más pequeños que los de las apps?**
En las apps el botón principal es alto y de letra grande, para tocarlo con el dedo. En la computadora se usa el ratón y a veces hay dos o tres botones juntos, como «Confirmar pago» y «Rechazar».
- **A (recomendada):** todos más bajos y con letra algo menor en la computadora, el principal y el que va a su lado; en el celular, iguales a los de las apps. El color es el mismo.
- **B:** igual de grandes en todas partes.

**P3. ¿Dejamos la ramita dibujada en todas las páginas?**
Es el dibujo de hojas de la esquina derecha. En la computadora queda detrás de botones y fechas, por ejemplo «Exportar CSV» en Pagos y la semana en Horario, y ensucia la lectura.
- **A (recomendada):** solo en Inicio y en la pantalla para iniciar sesión. Las demás conservan el color suave de la esquina.
- **B:** en todas las páginas, como en lo que aprobaste el 2 de diciembre.

**P4. ¿Quitamos de la web las frases de explicación, como en las apps?**
En las apps quitamos todas las frases sueltas. La web tiene varias, como «Todo el personal en un solo lugar: lo que se le debe a cada una según su período y lo que ya pagaste.» en Sueldos.
- **A (recomendada):** quitamos las que solo describen la página, y dejamos las que dan un dato («48 clientas · 41 con plan activo») o avisan qué va a pasar («Una clase con menos reservas se cancela sola 3 h antes de empezar.»). Es menos estricto que en las apps, porque en la web se decide sobre dinero y reglas.
- **B:** las quitamos todas, igual que en las apps.
- **C:** las dejamos todas.

**P5. ¿Quitamos «Volver» de las ventanas que preguntan antes de hacer algo?**
Por ejemplo «¿Quitar a Lucía de esta clase?» tiene hoy «Quitar» y «Volver». Otras dicen «Cancelar» en lugar de «Volver». En las apps se cierran con la ×.
- **A (recomendada):** igual que en las apps: una × arriba y un solo botón con la acción. También en los formularios, y en el aviso de una cuenta que no se puede cerrar todavía, que aprobaste con «Ir a Pagos» y «Volver»: quedaría «Ir a Pagos» y la ×.
- **B:** dejamos el segundo botón, siempre con la misma palabra: «Volver».

**P6. ¿Cambiamos «No vino» por «Faltó»?**
En Horario, en Sueldos y en la ficha de la clienta la web dice «No vino», y en otra parte de Sueldos ya dice «Faltó». Las apps dicen «Faltó».
- **A (recomendada):** «Asistió» y «Faltó» en todas partes.
- **B:** «No vino» en toda la web, también donde hoy dice «Faltó».

**P7. ¿Quitamos las pestañas que repiten el menú, en la computadora?**
En Horario, Promociones, Informes y Ajustes las mismas páginas salen dos veces: en el menú de la izquierda y en una fila de pestañas arriba. En Clientas, Dinero y Estudio salen solo en el menú.
- **A (recomendada):** solo en el menú, en todas las secciones. Quedan las pestañas que no están en el menú, como «Personal / Pagados» en Sueldos. El celular no cambia.
- **B:** se quedan en los dos sitios, como están.

**P8. ¿Tú o la coordinadora abren la web en una tablet?**
Los diseños de la web son para computadora y celular. No hay ninguno para tablet.
- **A (recomendada):** no dibujamos otra versión. La tablet acostada usa el diseño de computadora y la parada usa el de celular.
- **B:** sí la usan mucho, y dibujamos también la tablet. Es bastante más trabajo de diseño.

### AFT-033, point by point

| Point | State |
|---|---|
| No loose lines | P4 |
| Sheets without «Volver» | P5 |
| Errors in the red of «Cerrar sesión» | **Already answered.** The web boards draw errors in #A04640, and 344j keeps it (questions 8, 9 and 11, approved 2026-12-18). Blocked states stay neutral (337i). |
| «Asistió / Faltó» | P6 |

## 5. Representative screens

Six screens, each on the laptop (1440) and the phone (390), as **Antes | Propuesta**, plus one board of loose pieces. «Antes» is the «opción 3» board she approved, with its fault corrected where section 1 names one, so the comparison shows only the new look.

| N.º | Screen | Board | What it shows |
|---|---|---|---|
| 1 | Inicio with classes | `RW-inicio-con-clases` | Ground, branch, menu, search, branch selector, rose main card, «Cobrado hoy», closed figures, class rows, recommendations, links, phone tab bar |
| 2 | Horario, removing a client | `RW-horario-quitar` | The week, folded hours, full, cancelled and open class, detail column, panel tabs, initials, red action, veil, confirmation (P5) |
| 3 | Pagos, reviewing a payment | `RW-pagos-revisar` | List beside its detail, selected row, rose card with the amount, receipt, data rows, main button beside a red one (P2) |
| 4 | Pagos, every payment | `RW-pagos-todos` | Sortable table, tags, filters, search field, pages; rows on the phone |
| 5 | Editar plan | `RW-ajustes-plan-editar-error`: the form of `RW-ajustes-plan-editar-recomendacion` with one field in error | Side panel, fields, selects, field in error, help text, plan tag preview, the new fields; its first phone board |
| 6 | Informes · Dinero | `RW-informes-dinero` | Highlighted figure in rose, closed figures, comparison table, chart with amounts, views (P7) |
| 7 | Loose pieces | new system board | Menu for each role, opened menus, calendar, country list, toast, error and neutral notices, loading, empty, disabled button, enlarged receipt (`RW-pagos-comprobante`) and sign-in with the correct logo (`RW-acceso-login`), both as boards of their own, every text size; the plan card with its ring, a promotion card, a form section, the single-series chart, options to mark, the phone's day strip, closed selector, file zone, red tag, focused field |

Board 7 carries every row of the table that the six screens do not show. `RW-horario-clase-llena` goes beside screen 2, because the veil of the confirmation hides the week.

The boards come from the same generator: `MARCA_WEB=1 node docs/design/redesign/kit/build.cjs web <dir>` draws the Brand Book look, and without the variable it draws «opción 3».

## 6. The full conversion

**Progress (2026-12-22).** Every web board is converted: `MARCA_WEB=1` draws 1210 boards, all of `design/web` included. The generator took over the later corrections that lived only on `design/web`, the boards of 333, 338b and 339, and the drawing faults of section 1. «Volver» and «Cancelar» are gone from panels and dialogs, sentences that only describe a page are gone, and «Faltó» is used everywhere.

States drawn for the first time, on both sizes:

| State | Board |
|---|---|
| Phone twins of 333 | `RW-ajustes-planes-recomendacion`, `-plan-editar-recomendacion`, `-plan-etiqueta-repetida`, `-sucursal-editar-contacto`, `-sucursal-dos-numeros`, `-reglas-sin-tope` |
| Nuevo plan and Nueva sucursal with every field | `RW-ajustes-plan-nuevo`, `RW-ajustes-sucursal-nueva` |
| Contact errors, five numbers | `RW-ajustes-sucursal-contacto-errores`, `RW-ajustes-sucursal-cinco-numeros` |
| Calendar open, country list, country not found | `RW-gastos-calendario`, `RW-personal-nuevo-paises`, `RW-personal-nuevo-pais-sin-resultado` |
| «Avísame» empty, incomplete phone | `RW-clientas-avisame-vacio`, `RW-clientas-avisame-celular-incompleto`, `RW-clientas-ficha-celular-incompleto` |
| Attendance missing or in review | `RW-sueldos-aprobar-falta-asistencia`, `RW-sueldos-asistencia-en-revision` |
| Pay period, salary and code that cannot be read or saved | `RW-personal-periodo-sin-leer`, `RW-personal-periodo-sin-guardar`, `RW-personal-sueldo-sin-leer` |
| Receipt no longer available, row menu on the phone | `RW-pagos-revisar-comprobante-no-disponible`, `RW-pagos-menu-cel` |

`RW-sueldos-personal*` now shows December by pay period, as `RW-sueldos-por-periodo`. In that approved board Gabriela's payout QR says «Tiene un problema» while the panel beside it shows the QR; a reported QR is never shown, so the tag is «Listo».

**Review.** Four independent reviewers, split by section, looked at the rendered boards of both sizes. Their findings were fixed, and a fifth one looked at the fixed boards again. What changed in the shared pieces, for whoever builds this:

- A page's empty or error state has no box, and on the computer its button is as wide as its text.
- A list that loads has the box of the list it becomes: flat on the phone.
- «Anterior» and «Siguiente» are at 40 % when there is no page to go to.
- A refusal that only informs (booking a full class, closing an account with a payment under review) is a neutral line with an outlined button, as 337i asked.
- The profile form in the client's file, «Corregir», «Reemplazar factura» and «Reservar a una clienta» close with a ×.
- «Celular» is one box: flag, code and arrow, then the digits, as the web already has it.
- Behind the veil of a form, Planes, Sucursales and Tipos de clase keep their table.
- «Hasta 80 caracteres.» and «Hasta 60 caracteres.» replace two messages the code still shows in English.

**Ends of the lines.** After the owner's corrections to both apps, the 1210 boards were searched for the same three patterns. There was no wide button between loose lines and no calendar or filter block without sides. What was corrected:

- The action at the end of a row («Quitar», «Ver», «Dejar de enviar», the bin of a category) ends where the line ends. Its touch area is at least 44 px and goes past the line on the right; the list does not cut it.
- The account at the foot of the menu: the photo starts and the arrow ends with the line. The pressable area is 8 px wider on each side and starts below the line.
- «Hoy» and «Borrar» in the calendar, and the × of a cancelled class on the phone, are level with their line.
- On the phone, the open lines of a salary and the loading list of Equipos have one line where there were two.

No board draws hover or keyboard focus. When built, the background and the ring cover that whole area and are never cut at the line.

**The three details of the approval.**

- Gastos on the computer: «Editar» is centred with its row.
- Sueldos on the computer: «Pagar», enabled or not, and «Ver comprobante» end where the content of the table ends. «Sin comprobante», the text that takes their place, follows them.
- A card that ends in a text link has the same space below the link as on its other sides. The touch area stays at 44 px and goes over the padding. This covers the class notices, the total of Gastos, the invoice file on the phone, «Cobrado hoy» and «Clientas» on Inicio, the empty recommendations, the waiting list on the phone, the payout QR, the payments of a client, the sign-in card on the computer, the calendar and the client search. The sign-in sheet on the phone keeps its space: it reaches the bottom edge of the screen.

**Sample data.** Dates, counts and names that contradicted each other were corrected. One remains: the summary of `RW-sueldos-por-periodo` is the approved board of 339 and its totals are not those of `RW-sueldos-personal`.

**The client list on the computer.** The owner on 2026-12-22: «sí, que la lista muestre todo como hoy». The list is a table with the eight columns of `client-columns.tsx`, in its order and with its words: Clienta (with her Fundadora number), Contacto, Plan, Le quedan, Vence, Última clase, Invitada por, Estado. «Avísame» adds «Pidió aviso el…» and «Sin celular». A plan that ends within 3 days has its date in the filled tag, as the code does. There are no sort icons, because the web does not sort this list. «Cuenta cerrada» has the columns of `closed-account-columns.tsx`. Two boards are new, only for the computer: `RW-clientas-cargando` and `RW-clientas-textos-largos`. The phone does not change. **She approved the list on 2026-12-22**, after seeing it with the usual sample and with long texts.

**The phrase of «Para contactar».** The owner on 2026-12-22 keeps «5 clientas · seguimiento de sus primeros 90 días», on both sizes, in every state that has loaded its data.

**A difference the code must build: the client's file opens beside the list.** The owner decided it on 2026-12-22. On the computer, the file opens beside the list, as `RW-clientas-ficha` draws it, and while it is open the table becomes short rows with the open client filled. Today's code does something else: `CatalogPage` opens the file in `SidePanel`, over the darkened table. The code changes to match the boards; the boards stay. On the phone the file is still its own screen.

**«Por vencer» is 3 days.** The owner on 2026-12-22 keeps the count of the system (`client-directory-filter.ts`). The figure says «en los próximos 3 días», and only a plan that ends within 3 days carries the mark: the tag «Por vencer» in the rows, on the phone and beside an open file, and the date in the filled tag in the table. «Estado» in the table stays as the code writes it. In the sample, today is Friday 27 November: Lucía ends on Monday 30 November and carries the mark; Mariana ends on 4 December and reads «Activa».

**Sueldos › Pagados.** «Ver», «Adjuntar» and the heading of their column end where the content of the table ends, as «Pagar» does. «Editar» in Gastos stays as she approved it, centred with its row.

**Start-up screen.** `RW-marco-arranque` still drew the earlier logo; it now has the Brand Book logo of the sign-in page.

**Export.** 1212 boards are in `design/web/`, with `emma-logo-marca.png` and a new `canvas.json` laid out by section. They come straight from the generator, as the orchestrator asked, and not from a canvas: `MARCA_WEB=1 node docs/design/redesign/kit/build.cjs web <dir>`, the illustrations and both logos copied into `<dir>/project`, and `MARCA_WEB=1 node docs/design/redesign/kit/exportar-web.cjs <dir> todo`. The generator of `feature/apps-brand-book` at `d9728eb96` draws the same 1212 files.

**Differences found while preparing the code, answered by the owner on 2026-12-22:**

1. **Sorting: no.** The tables stay unsorted, as the web has them. The boards of Pagos, Caja, Sueldos, Gastos, Movimientos and Informes · Dinero lost their sort icons in the generator; 52 boards changed in `design/web/`.
2. **Congelamientos por decidir: keep the plan** in the list, as the web shows it. Its page waits for the change from «Congelamiento» to «Pausa», with its own boards.
3. **The client's file: build both.** «Próxima clase» is in Resumen, after the plan, and the Fundadora number is in the header line. The number comes with the list, so a link to the file has it too. The class is the first one she has booked, from the request of «Reservas»; its row opens that tab. Three states have no board and follow the blocks of the file: bones while it loads, «No pudimos cargar su próxima clase» with «Reintentar», and «No tiene clases reservadas.» in the box of an empty block. Without an active plan the block is not there, as the boards of a client without a plan draw it.

## Unchanged

The boards of both apps, and the web's code.
