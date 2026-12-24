# Follow-up 352: web boards that had fallen behind, corrected after the 1.7.0 audit

Targets: boards in `design/web/`, each with its phone board (`-cel`). No client or staff board changes. A tablet held upright uses the phone's design, also at 1024 and 1032 px, and a tablet held sideways the computer's, so neither has boards of its own.

Written 2026-12-24. The web is already built this way (Test 281), and the boards are corrected: `docs/design/redesign/kit/correcciones-web.cjs`, 527 boards changed and two retired; no canvas. The texts and details of parts 1 and 2 were approved on 2026-12-23 and 2026-12-24. Part 3 copies what the web already does. What this list does not name stays as it is.

## 1. In every board that shows it

- **«Faltan N datos para guardar»** (40 boards): the number only, without the names of the fields. It counts empty fields; a value that is wrong is marked in its field and is not counted, so `RW-ajustes-plan-editar-error`, `RW-ajustes-sucursal-contacto-errores`, `RW-campana-clases-fuera` and `RW-equipos-cantidad-errores` lose the box, and `RW-ajustes-plan-errores` says 3.
- **«página 1 de 1»** (158 boards): gone. The page is named only when there is more than one.
- **An empty list's title**: 24. **The name in each row** of Planes, Tipos de clase and Sucursales: 14, as in Clientas.
- **«Clientas para contactar» on Inicio** (`RW-inicio*`, `RW-marco-*`): without «Primeros 90 días sin reservar».
- **WhatsApp of a purchase whose receipt is missing** (no board draws it): «Hola, {nombre}. Falta enviar tu comprobante. Abre tu compra y toca “Enviar comprobante”. ¿Te ayudo?»
- **One word for each thing**:

| Before | Now |
|---|---|
| «La nómina y los ingresos por QR se ven solo en «Todas las sucursales».» | «Sueldos y QR: solo en «Todas las sucursales».» |
| «No pudimos cargar la nómina.» | «No pudimos cargar los sueldos pagados.» |
| «8 reservas reembolsadas» | «8 reservas vuelven a su plan» |
| «El plan que sigue también se mueve» | «El próximo plan también se mueve» |
| «Puedes cambiar sus sedes» | «Puedes cambiar sus sucursales» |
| «Las suscripciones vigentes…» | «Los planes vigentes…» |
| «Ver gastos borrados» | «Ver gastos eliminados» |
| «WEBP» | «WebP» |
| «Registrar retiro» and «Registrar reposición» in the help of Editar insumo | «Retiro» and «Reposición» |
| «Vuelve y resérvala directamente.» | «Ya hay lugar. Resérvala de nuevo.» |
| «Arrastra el archivo o haz clic», on a touch screen | «Elige un archivo» |
| «Ctrl K», on a touch screen | nothing |
| «La trajo la instructora Ana» | «La trajo Ana, del equipo» |
| «quedan como traídas por ella» | «quedan a su nombre» |
| «Se elige al crearla» | «Se elige al crear la cuenta» |
| «la administradora», in the health pause and an expired invitation | «Administración» |
| «con un tope de 12 por clase» | «hasta 12 por clase» |
| «Es el QR de prueba del servidor» | «Es un QR de prueba: sube el del estudio» |

## 2. Approved details, board by board

- `RW-sueldos-personal`, `-personal-pagado`, `-personal-nutricionista`, `-personal-sin-comprobante`, `-por-periodo`, `-comprobante`, `-asistencia-en-revision` and the `RW-sueldos-pagar-*` with the cards: «Ya pagado» says only «1 persona».
- `RW-sueldos-comprobante`: the enlarged receipt is titled «Comprobante de Lorena Choque».
- `RW-personal-sueldo`, `-error`: with another amount before, «Noviembre: Bs 2.800.» `-nutricionista` has only ever had one amount, so its sentence stays; with another before it would say «Noviembre: Bs 50 por evaluación.»
- `RW-personal-nuevo-rechazo`, `RW-equipos-agregar-rechazo`: a refusal about one field goes under that field, as `RW-personal-codigo-error` and `RW-ajustes-tipo-rechazo` already drew it.
- `RW-personal-foto-error`: add **Cambiar foto**.
- `RW-ajustes-plan-oculto`: no buttons, fields that are only read, «Este plan no se edita.»
- `RW-ajustes-plan-rechazo`, `RW-ajustes-sucursal-rechazo`: «Ese nombre ya existe.» under «Nombre», instead of the general box.
- `RW-ajustes-reglas-guardado`, `RW-ajustes-qr-subido`: the confirmation floats at the foot.
- `RW-promos-imagen-quitada`: **Guardar borrador** and **Publicar**.
- `RW-pagos-todos` and the five that show it behind a menu or a question: no «⋯» on a rejected payment.
- `RW-informes-vacio`: Renovación shows «—» and «Ningún plan terminó».
- `RW-informes-simulador`: Bajo and Alto with the exact 80 % and 120 %.
- `RW-clientas-congelamientos-pendiente`: the plan on its own line, under the name.
- `RW-clientas-cerrar-cuenta*`: «pierde las 6 clases que le quedan».
- `RW-clientas-contactar-vacio`: only «Nadie para contactar por ahora.»
- `RW-equipos-baja-dano`: «Sale del total de Balones…».

## 3. Boards behind the web

- `RW-inicio-sin-sucursal`: no active Branch cannot happen; remove it.
- `RW-clientas-cerrar-cuenta-reservas`: «…también termina, sin reembolso.»
- `RW-clientas-dejar-de-enviar-error`: the question stays open with the error inside.
- `RW-clientas-ficha-vencida`: without **Devolver una clase**. `RW-clientas-ficha-desactivada`: without buttons.
- `RW-pagos-factura-sin-archivo`: add the area to upload the file.
- `RW-gastos-eliminar`: «Sale de la lista y queda en «Ver gastos eliminados» del mes, con quién y cuándo…»
- `RW-personal-invitacion-rechazo`, `RW-personal-correo-rechazo`: the box goes in «Datos», beside the button that was tapped.
- `RW-insumos-cel`, `-aviso`, `-coordinadora`, `-stock-bajo`: **Retiro** and **Reposición** on each Supply.
- `RW-equipos-agregar-rechazo`: «Ya hay un Reformer 9 en esta sucursal.»
- `RW-informes-dinero*`, `RW-informes-finanzas*`: no «+» before a gain; only a loss has a sign.

## Not changed

- `RW-informes-dinero-sucursal`, `RW-pagos-rechazar`, `RW-ajustes-qr-subiendo` and the heights of the table rows were already right: the web was corrected to match them.
- Two people editing the same record at once (6-14) stays for after 1.7.0.
