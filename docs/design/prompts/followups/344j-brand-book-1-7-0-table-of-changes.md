# Follow-up 344j: the table of changes for release 1.7.0

Targets: every board in `design/` (client and staff; phone, tablet and Android tablet), in phase 2. For now, only the table and its board.

Written 2026-12-18. The owner approved the «Alternativa pulida (1.7.0)» of [344i](./344i-brand-book-release-1-7-0-visual-only.md). Before every board moves to 1.7.0, this table fixes one answer per role. The same role always gets the same result in both apps.

## How the table was made

- **«Antes»** is today's value: a token in `packages/mobile-core/src/ui/tokens.ts`, a type style in `type-scale.ts` and `fonts.ts`, or one of the few hard-coded colours in the apps and mobile-core.
- **«1.7.0»** is what the approved 344i boards draw for that role (`C01h`, `C02`, `C03`, `C04`, `E-I01`), plus the 344i system board `SYS-marca`. Each row names the boards it was read from.
- A role that does not appear on those boards is not decided here. It is listed under «Open questions» with only what the 344 rule would give, for the owner to accept or change.
- The table lives in `docs/design/redesign/kit/tabla-1-7-0.cjs`. `marca.cjs` draws it as the first board on the canvas, «Tabla de cambios», and phase 2's automated check will read it to compare every board.

## Exceptions, each with its reason

- **The main card's hour** is Crimson 28 and **a list's hour** is Crimson 22, larger than titles of the same size before. The hour is read first ([344e](./344e-brand-book-larger-hours.md)).
- **On a Rosa empolvado surface** (the main card and the quick links), text, icons and links are rosa cacao `#6A4643` (4.65:1), not Plomo or Rosa profundo. Rosa profundo on `#DABDB8` is 2.91:1, and the owner found Plomo there too close to black ([344l](./344l-brand-book-rosa-cacao-on-rosa-empolvado.md)).
- **The primary button's label** is `#FFFFFF`; white text elsewhere on Rosa profundo is `#FFFDFA`. That is how [344d](./344d-brand-book-a-with-rosa-links.md) drew the button. Both pass: 5.11:1 and 5.03:1.
- **The class description** grows from 14 to 15 ([344f](./344f-brand-book-readable-text-plain-tabs.md)).
- **Chips, day names, counts and tags** keep 12 px so their shape does not change (344f).
- **The tab bar** is the only element that keeps a shadow ([344g](./344g-brand-book-competitive-alternative.md)).

## The table: roles on the approved boards

### Fondos y superficies

| Rol | Antes | 1.7.0 | Dónde aparece | Tableros |
|---|---|---|---|---|
| Fondo de pantalla | background, rosa 50 #FEF6F2; manchas rosa 200 #E7CCBF | Marfil #FAF7F2; mancha arriba a la derecha Rosa empolvado (rgba 218,189,184), abajo a la izquierda Arena (rgba 216,201,187), más grandes | Todas las pantallas | C01h C02 C03 C04 E-I01 |
| Tarjeta blanca (toda tarjeta blanca de radio 20; no los botones, el pie fijo ni las hojas) | card #FFFBFB, borde 1 px rosa 100 #F9E7DF, radio 20, sombra card | Sin caja: transparente sobre Marfil, línea #EFE1DD arriba y abajo, radio 0, sin sombra; el relleno de cada pieza no cambia | Listas, Detalle, Inicio, Agenda | C02 C03 C04 E-I01 |
| Hoja (acceso, formularios, confirmaciones) | card #FFFBFB, sombra floating | #FFFDFA, sin sombra | Iniciar sesión y toda hoja | C01h |
| Tarjeta principal (y tarjeta de hora en Detalle) | emphasis #93615D con degradado #9C6864 → #93615D, radio 24, sombra hero, texto blanco, ilustración blanca | Rosa empolvado #DABDB8 plano, radio 24, sin sombra; texto, iconos y enlaces en rosa cacao #6A4643 (4,65:1, 344l); ilustración en su línea, también en cacao | Inicio, Detalle de clase, Mi agenda | C02 C04 E-I01 |
| Accesos rápidos | card #FFFBFB, borde #F9E7DF, radio 20, sombra card; disco rosa 100 #F9E7DF | Caja #DABDB8 plana, radio 20, sin borde ni sombra; disco #EFE1DD; texto e icono en rosa cacao #6A4643, Fira 500 14 (344l) | Inicio | C02 |
| Barra de pestañas | #FFFBFB, borde #F9E7DF, sombra rgba(147,97,93,.55); fundido #FEF6F2 | #FFFDFA, borde #EFE1DD, sombra rgba(74,74,74,.55) (la única sombra); fundido #FAF7F2 | Todas las pantallas con pestañas | C02 C03 C04 E-I01 |
| Línea divisoria | hairline / divider, rosa 100 #F9E7DF | #EFE1DD, 1 px, de borde a borde en las listas | Listas y secciones | C02 C03 C04 E-I01 |
| Anillo del disco de una fila | rule / borderSoft, rosa 200 #E7CCBF, anillo interior de 1 px | Rosa empolvado #DABDB8, anillo interior de 1 px | Discos de 48 px con ilustración en Reservar y Mi agenda | C03 E-I01 |
| Blanco de piezas (chips, casillas, campos, brillo de imagen) | white #FFFBFB | #FFFDFA | Ambas apps | C01h C02 C03 E-I01 |

### Texto

| Rol | Antes | 1.7.0 | Dónde aparece | Tableros |
|---|---|---|---|---|
| Tinta de todo texto | ink #93615D | Plomo cálido #4A4A4A; sobre Rosa empolvado #DABDB8, rosa cacao #6A4643 (344l) | Ambas apps | C01h C02 C03 C04 E-I01 |
| Título de página | titulo-pagina, Lora Medium 30 | Oranienbaum 34 | Saludo, Reservar, Hola | C02 C03 E-I01 |
| Hora grande | hora-grande, Lora Medium 48 | Oranienbaum 54 | Detalle de clase | C04 |
| Título de sección y cifra | titulo-seccion y cifra, Lora Medium 24 | Crimson Pro SemiBold 26 | Detalle («Mat Pilates»), plan («35») | C02 C04 |
| Hora de la tarjeta principal | Lora Medium 24 | Crimson Pro SemiBold 28 (excepción 344e: la hora se lee primero) | Inicio, Mi agenda | C02 E-I01 |
| Título de lista y número de día | titulo-lista, Lora Medium 18 | Crimson Pro SemiBold 20 | «Accesos rápidos», «Martes 1 de diciembre», tira de días | C02 C03 E-I01 |
| Hora en una lista | Lora Medium 18 | Crimson Pro SemiBold 22 (excepción 344e) | Reservar, Mi agenda | C03 E-I01 |
| Título de fila | titulo-fila, Work Sans SemiBold 16 | Fira Sans Medium 16 | Plan, «Sobre la clase» | C02 C04 |
| Cuerpo | cuerpo, Work Sans Regular 15 | Fira Sans Regular 15 | Textos largos; descripción de la clase (antes 14, sube a 15 por 344f) | SYS-marca C04 |
| Compacto | compacto, Work Sans Regular 14 | Fira Sans Regular 14 | Líneas de la tarjeta, datos | C02 C04 E-I01 |
| Compacto fuerte (nombre en fila, etiqueta de campo, volver) | compacto-600, Work Sans SemiBold 14 | Fira Sans Medium 14 | «Cadillac», «Correo electrónico», «‹ Reservar» | C01h C03 C04 E-I01 |
| Secundario | secundario, Work Sans Regular 13 | Fira Sans Regular 14 (344f) | «Daniela Ortiz · 50 min», avisos cortos | C02 C03 E-I01 |
| Etiqueta en mayúsculas (eyebrow) | etiqueta, Work Sans Bold 12, mayúsculas | Fira Sans SemiBold 14, mayúsculas (344f), Plomo; sobre la tarjeta principal, rosa cacao #6A4643 | «Tu próxima clase», «Próxima», rol del staff | C02 E-I01 |
| Pastilla (chips, nombres de día, contadores, etiquetas) | pastilla, Work Sans Bold 12 | Fira Sans SemiBold 12 (mantiene 12 para no cambiar la forma) | Chips, tira de días, contadores | C02 C03 E-I01 |

### Acciones

| Rol | Antes | 1.7.0 | Dónde aparece | Tableros |
|---|---|---|---|---|
| Botón principal | primary #93615D, texto #FFFBFB Work Sans Bold 16, sombra button | Rosa profundo #93615D, texto #FFFFFF Fira Sans Bold 19, sin sombra (5,11:1) | Ambas apps | C01h C02 C04 |
| Botón chico con borde | #FFFBFB, borde 1 px rosa 400 #CDA697, texto ink Work Sans Bold 14, sombra | #FFFDFA, borde 1 px #C8A09D, texto Plomo Fira Sans SemiBold 14, sin sombra | «Hoy» en Mi agenda | E-I01 |
| Enlace | enlace, Work Sans Bold 14 subrayado, ink | Rosa profundo #93615D Fira Sans SemiBold, sin subrayado, del tamaño de su línea, área táctil 44 px (4,78:1 en Marfil) | «¿Olvidaste tu contraseña?», «Regístrate» | C01h |
| Enlace dentro de la tarjeta principal | Work Sans Bold 14, blanco | Rosa cacao #6A4643 Fira Sans SemiBold 14, con flecha › (344l; Rosa profundo sobre #DABDB8 da 2,91:1) | «Ver mi reserva ›», «Ver la lista» | C02 E-I01 |
| Acción dentro de la tarjeta principal («Cancelar reserva») | texto Work Sans Bold 14 blanco, sin forma de botón | Enlace rosa cacao con flecha, «Cancelar reserva ›», igual que «Ver mi reserva ›»: Fira SemiBold 14, a la derecha en su propia línea al pie de la tarjeta, 44 px; abre la misma confirmación de hoy (344n) | Mis reservas (tarjeta de la próxima clase) | C05g |

### Selección y estados

| Rol | Antes | 1.7.0 | Dónde aparece | Tableros |
|---|---|---|---|---|
| Elegido (chip, día, fila) | #93615D, texto #FFFBFB, sombra disc | Rosa profundo #93615D, texto #FFFDFA, sin sombra | «Todas», el día elegido | C03 E-I01 |
| Chip sin elegir | #FFFBFB, borde 1 px #CDA697, texto ink, sombra disc | #FFFDFA, borde 1 px #C8A09D, texto Plomo Fira SemiBold 12, sin sombra | Filtros de tipo de clase | C03 |
| Pestaña activa | disco #93615D 36 px con icono blanco 20, texto ink Work Sans Bold 12 | Sin disco: icono 22 y texto Rosa profundo Fira Sans SemiBold 14 | Barra de pestañas | C02 C03 C04 E-I01 |
| Pestaña sin elegir | pestana, Work Sans Medium 12, ink | Fira Sans Medium 14, Plomo | Barra de pestañas | C02 C03 C04 E-I01 |
| Etiqueta sólida («1 lugar») | #93615D, texto #FFFBFB Work Sans Bold 12 | Rosa profundo #93615D, texto #FFFDFA Fira SemiBold 12 | Reservar | C03 |
| Etiqueta con borde («Llena») | #FFFBFB, borde #CDA697, texto ink | #FFFDFA, borde #C8A09D, texto Plomo | Reservar | C03 |
| Etiqueta sobre la tarjeta principal («En 3 días», la fecha) | #FFFBFB, texto ink | Sin caja: texto rosa cacao #6A4643 como la etiqueta en mayúsculas, Fira SemiBold 14 (344n, opción A) | Inicio, Detalle de clase | C02 C04 C05g |
| Contador | #93615D, texto blanco Bold 12, anillo blanco 2 px | Rosa profundo, texto #FFFDFA Fira SemiBold 12, sin anillo | Campana de Inicio y Mi agenda | C02 E-I01 |
| Lugares de una fila («7 lugares ›») | Work Sans SemiBold 14, ink, flecha ink | Fira Sans Medium 14, Plomo, flecha Plomo | Reservar | C03 |
| Anillo del plan | arco #93615D, pista rosa 100 #F9E7DF | arco Rosa profundo #93615D, pista #EFE1DD | Inicio | C02 |

### Piezas

| Rol | Antes | 1.7.0 | Dónde aparece | Tableros |
|---|---|---|---|---|
| Campo de texto | #FFFBFB, borde 1 px rosa 400 #CDA697, radio 14 | #FFFDFA, borde 1 px Plomo #4A4A4A (8,73:1), radio 14 | Formularios de ambas apps | C01h |
| Círculo de iniciales | secondaryAccent #93615D, letras blancas Bold 14 | #EFE1DD, letras Plomo Fira SemiBold 14 | Inicio, listas de clientas | C02 |
| Disco de icono | rosa 100 #F9E7DF | #EFE1DD | Accesos rápidos, filas con icono | C02 |
| Iconos y flechas | ink #93615D | Plomo #4A4A4A; Rosa profundo solo en la pestaña activa; sobre Rosa empolvado, rosa cacao #6A4643 | Ambas apps | C02 C03 C04 E-I01 |
| Sombras | button, card, hero, disc, footer, sheet, toast (rgba 147,97,93) y las fijas de plan-cards y trainer-roster | Ninguna; solo la barra de pestañas conserva la suya en rgba(74,74,74,.55) | Ambas apps | C01h C02 C03 C04 E-I01 |
| Fundido de la ilustración en la tarjeta principal | máscara de transparencia en los tableros; main-card.tsx la pinta con rgba(147,97,93,1 → 0) | Máscara de transparencia sin color, como dibujan los tableros | Tarjeta principal | C02 C04 E-I01 |

### Letras

| Rol | Antes | 1.7.0 | Dónde aparece | Tableros |
|---|---|---|---|---|
| Serif | Lora Medium (Lora_500Medium) | Oranienbaum Regular desde 30 px; Crimson Pro SemiBold debajo | fonts.ts, type-scale.ts | C02 C03 C04 E-I01 |
| Sans | Work Sans 400 / 500 / 600 / 700 | Fira Sans 400 / 500 / 500 / 600; Bold 700 solo en el botón principal | fonts.ts, type-scale.ts | C01h C02 C03 C04 E-I01 |

## Open questions for the owner

These roles do not appear on the five approved boards or the system board, so the table does not decide them. Each proposal is what the 344 rule gives; [344k](./344k-brand-book-open-questions-drawn.md) draws them on real boards so the owner can decide by looking.

| N.º | Rol | Antes | Propuesta (sin aprobar) | Dónde aparece |
|---|---|---|---|---|
| 1 | Panel de detalle en tablet (lista y detalle lado a lado) | columnas con tarjetas blancas #FFFBFB, borde y sombra | columnas planas sobre Marfil, filas con líneas #EFE1DD, la columna separada por su línea; lo elegido en Rosa profundo | Tablet y tablet Android |
| 2 | Destacado | destacado, Work Sans Bold 19 | Fira Sans SemiBold 19 | Montos y frases destacadas |
| 3 | Título de bloque | titulo-bloque, Lora Medium 22 | Crimson Pro SemiBold 24 | Títulos de hojas y bloques |
| 4 | Cifra grande | cifra-grande, Lora Medium 34 | Oranienbaum 38 | Montos grandes (pagos, sueldos) |
| 5 | Texto de ejemplo en un campo vacío | Work Sans Italic, del tamaño del campo (15), ink | Fira Sans Italic 15, Plomo | Campos vacíos |
| 6 | Pie de Perfil | Work Sans 13, ink; enlaces Bold 13 subrayados (tokens: pie 12, texto-pie #8A5B57) | Fira Sans 14 Plomo; enlaces Rosa profundo SemiBold sin subrayado | Perfil (clienta y staff) |
| 7 | Botón grande con borde | boton-contorno: borde 1,5 px #93615D, texto #93615D Work Sans Bold 16 | borde 1,5 px Plomo, texto Plomo Fira Sans SemiBold 16 | Acciones secundarias de página |
| 8 | Acción destructiva | en los tableros: texto #A04640 en un botón blanco con línea; en la confirmación, borde 1,5 px y texto #A04640 (tokens: destructivo #A04640 con texto blanco) | se queda #A04640 (fuera del Brand Book): el texto en el botón #FFFDFA con línea #EFE1DD; en la confirmación, texto y borde; 6,0:1 | Perfil, confirmación de cierre |
| 9 | Avisos, banners y toasts | aviso de error #FFFBFB con borde y texto #A04640; aviso breve (toast) #93615D con texto blanco y sombra; aviso de línea en ink; línea blanca translúcida en la tarjeta principal | aviso de error #FFFDFA con borde y texto #A04640; aviso breve Rosa profundo con texto #FFFDFA, sin sombra; aviso de línea en Plomo; en la tarjeta principal la línea #C8A09D | Avisos, sin conexión, deshacer |
| 10 | Deshabilitado | en los tableros: el botón principal al 40 % de opacidad, con su motivo (tokens: rosa 50 con contorno rosa 400) | el botón principal 1.7.0 (Rosa profundo, Fira Bold 19) al 40 %, con su motivo. **Cerrada: aprobado por la dueña el 2026-12-22 para el botón principal ([349](./349-offline-and-disabled-button.md))** | Botones y opciones sin acción |
| 11 | Campo con error | en los tableros: borde 1,5 o 2 px #A04640 y el texto del error #A04640 (los tokens dicen error = ink) | se queda #A04640, borde y texto, en Fira Sans (6,0:1 sobre #FFFDFA) | Formularios de ambas apps |
| 12 | Bordes blancos translúcidos sobre la tarjeta principal | relleno rgba(255,251,251,.14), borde rgba(255,251,251,.55 / .75): chips de asistencia y sueldo del staff | sin caja ni borde; la etiqueta como texto cacao en mayúsculas y el chip como enlace cacao con flecha (344n, opción A) | Staff: asistencia, sueldo |
| 13 | Velo detrás de una hoja | scrim rgba(147,97,93,.5) | rgba(74,74,74,.5) | Hojas y diálogos |
| 14 | Cerrar una hoja (×) | rgba(147,97,93,.7) | Plomo al 70 %, rgba(74,74,74,.7) | Cabecera de hoja |
| 15 | Visor de promociones | fondo #1E1716, controles #FFFBFB | se queda oscuro #1E1716, controles #FFFDFA | Promociones (clienta) |
| 16 | Esqueletos de carga | rosa 200 #E7CCBF; en el lugar de la tarjeta principal, #E7CCBF con barras rosa 100 #F9E7DF | #EFE1DD sobre Marfil; en el lugar de la tarjeta principal, #DABDB8 con barras #EFE1DD, como la tarjeta cargada | Pantallas cargando |
| 17 | Barras de progreso y de gráfico | pista rosa 500 #B78380 en la tarjeta principal; gráfico de pagos en #B78380, #E7CCBF y #93615D con puntos iguales | en la tarjeta principal pista #EFE1DD y relleno rosa cacao (344n); en los gráficos segmentos y puntos en Plomo, Rosa empolvado y Rosa profundo, con los montos escritos al lado | Reservas de una clase, pagos del staff |
| 18 | Asa de la hoja | rosa 300 #DAB9AB | Arena #D8C9BB | Toda hoja |
| 19 | Rama decorativa | ill/rama.png en rosa 400 #CDA697 (también en C02 y E-I01 aprobados) | #C8A09D, el contorno de la paleta | Cabeceras con rama |

## Amended before publishing (2026-12-18)

The independent check (round 14) and the search for boards in 344k found errors. The owner chose option (a):

- **Three rows fixed.**
  - The #DABDB8 outline is the ring on the list-row discs, not the day boxes.
  - Flat cards keep each piece's own padding.
  - The tag on the main card also appears on C04.
- **The illustration fade is decided by the approved boards.** They use a transparency mask with no colour.
- **Three proposals are dropped**, because they are on no board and no screen: the header band, the «medio» block, and the class-type bars (`TypeBar` is unused).
- **Five real roles are added as open questions:**
  - the field-error colour #A04640;
  - loading skeletons;
  - progress and chart bars;
  - the sheet's grab handle;
  - the decorative branch.
- **Rows rewritten from what the boards actually draw:**
  - the field error, the Perfil footer, the large outlined button, notices and disabled buttons;
  - the white card, which now covers every radius-20 white card except buttons, the fixed footer and sheets, as 344g says.
- **`SYS-marca` chips:** «Todas», «Cadillac» and «1 lugar» are 12 px, matching the approved screens.

## Phase 2, after the owner's answers

- Every board in `design/` (client and staff; phone, tablet and Android tablet) moves to 1.7.0 through the generator, following this table exactly.
- An automated check compares every board against the table, not a sample.
- Deferred behaviour stays out: one-tap booking, «Reservada ✓» with «Deshacer», «¡Listo!» and the haptic (344i).

## Amended after 344l and 344m (2026-12-18)

The owner approved «rosa cacao» (344l) for 1.7.0. Text, icons and links on Rosa empolvado #DABDB8 surfaces are #6A4643 (4,65:1), and the card illustration follows. [344m](./344m-brand-book-cacao-pills-and-card-action.md) adds two things. The white pills on those cards take cacao text, and a cacao outline where they have one. The one plain-text action on a card, «Cancelar reserva», becomes a small white button. The rows for the main card, quick links, text ink, eyebrow, in-card link, card tag and icons record this, and a new row covers the in-card action. Open question 12 now proposes the same cacao pill.

## Amended after 344n (2026-12-18)

The owner chose [344n](./344n-brand-book-no-white-on-rose-cards.md)'s Opción A, so there is no white on the rose cards. The card tags are cacao text in the eyebrow style. «Cancelar reserva ›» is a cacao link with an arrow like «Ver mi reserva ›», replacing 344m's white button. The rows for the card tag and the in-card action, and open questions 12 and 17, record this.
