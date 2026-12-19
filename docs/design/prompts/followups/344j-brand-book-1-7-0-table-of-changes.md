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
- **A link on the main card** stays Plomo, not Rosa profundo. Rosa profundo on `#DABDB8` is 2.91:1.
- **The primary button's label** is `#FFFFFF`; white text elsewhere on Rosa profundo is `#FFFDFA`. That is how [344d](./344d-brand-book-a-with-rosa-links.md) drew the button. Both pass: 5.11:1 and 5.03:1.
- **The class description** grows from 14 to 15 ([344f](./344f-brand-book-readable-text-plain-tabs.md)).
- **Chips, day names, counts and tags** keep 12 px so their shape does not change (344f).
- **The tab bar** is the only element that keeps a shadow ([344g](./344g-brand-book-competitive-alternative.md)).

## The table: roles on the approved boards

### Fondos y superficies

| Rol | Antes | 1.7.0 | Dónde aparece | Tableros |
|---|---|---|---|---|
| Fondo de pantalla | background, rosa 50 #FEF6F2; manchas rosa 200 #E7CCBF | Marfil #FAF7F2; mancha arriba a la derecha Rosa empolvado (rgba 218,189,184), abajo a la izquierda Arena (rgba 216,201,187), más grandes | Todas las pantallas | C01h C02 C03 C04 E-I01 |
| Tarjeta blanca (listas, datos, plan, sobre la clase) | card #FFFBFB, borde 1 px rosa 100 #F9E7DF, radio 20, sombra card | Sin caja: transparente sobre Marfil, línea #EFE1DD arriba y abajo, radio 0, sin sombra, relleno 12 px vertical | Listas, Detalle, Inicio, Agenda | C02 C03 C04 E-I01 |
| Hoja (acceso, formularios, confirmaciones) | card #FFFBFB, sombra floating | #FFFDFA, sin sombra | Iniciar sesión y toda hoja | C01h |
| Tarjeta principal (y tarjeta de hora en Detalle) | emphasis #93615D con degradado #9C6864 → #93615D, radio 24, sombra hero, texto blanco, ilustración blanca | Rosa empolvado #DABDB8 plano, radio 24, sin sombra, texto Plomo #4A4A4A (5,04:1), ilustración en su línea Rosa profundo | Inicio, Detalle de clase, Mi agenda | C02 C04 E-I01 |
| Accesos rápidos | card #FFFBFB, borde #F9E7DF, radio 20, sombra card; disco rosa 100 #F9E7DF | Caja #DABDB8 plana, radio 20, sin borde ni sombra; disco #EFE1DD; texto Plomo Fira 500 14 | Inicio | C02 |
| Barra de pestañas | #FFFBFB, borde #F9E7DF, sombra rgba(147,97,93,.55); fundido #FEF6F2 | #FFFDFA, borde #EFE1DD, sombra rgba(74,74,74,.55) (la única sombra); fundido #FAF7F2 | Todas las pantallas con pestañas | C02 C03 C04 E-I01 |
| Línea divisoria | hairline / divider, rosa 100 #F9E7DF | #EFE1DD, 1 px, de borde a borde en las listas | Listas y secciones | C02 C03 C04 E-I01 |
| Contorno suave (casilla de día sin elegir) | rule / borderSoft, rosa 200 #E7CCBF | Rosa empolvado #DABDB8 | Tira de días | C03 E-I01 |
| Blanco de piezas (chips, casillas, campos, brillo de imagen) | white #FFFBFB | #FFFDFA | Ambas apps | C01h C02 C03 E-I01 |

### Texto

| Rol | Antes | 1.7.0 | Dónde aparece | Tableros |
|---|---|---|---|---|
| Tinta de todo texto | ink #93615D | Plomo cálido #4A4A4A | Ambas apps | C01h C02 C03 C04 E-I01 |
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
| Etiqueta en mayúsculas (eyebrow) | etiqueta, Work Sans Bold 12, mayúsculas | Fira Sans SemiBold 14, mayúsculas (344f), Plomo | «Tu próxima clase», «Próxima», rol del staff | C02 E-I01 |
| Pastilla (chips, nombres de día, contadores, etiquetas) | pastilla, Work Sans Bold 12 | Fira Sans SemiBold 12 (mantiene 12 para no cambiar la forma) | Chips, tira de días, contadores | C02 C03 E-I01 |

### Acciones

| Rol | Antes | 1.7.0 | Dónde aparece | Tableros |
|---|---|---|---|---|
| Botón principal | primary #93615D, texto #FFFBFB Work Sans Bold 16, sombra button | Rosa profundo #93615D, texto #FFFFFF Fira Sans Bold 19, sin sombra (5,11:1) | Ambas apps | C01h C02 C04 |
| Botón chico con borde | #FFFBFB, borde 1 px rosa 400 #CDA697, texto ink Work Sans Bold 14, sombra | #FFFDFA, borde 1 px #C8A09D, texto Plomo Fira Sans SemiBold 14, sin sombra | «Hoy» en Mi agenda | E-I01 |
| Enlace | enlace, Work Sans Bold 14 subrayado, ink | Rosa profundo #93615D Fira Sans SemiBold, sin subrayado, del tamaño de su línea, área táctil 44 px (4,78:1 en Marfil) | «¿Olvidaste tu contraseña?», «Regístrate» | C01h |
| Enlace dentro de la tarjeta principal | Work Sans Bold 14, blanco | Plomo Fira Sans SemiBold 14 (excepción: Rosa profundo sobre #DABDB8 da 2,91:1) | «Ver mi reserva ›», «Ver la lista» | C02 E-I01 |

### Selección y estados

| Rol | Antes | 1.7.0 | Dónde aparece | Tableros |
|---|---|---|---|---|
| Elegido (chip, día, fila) | #93615D, texto #FFFBFB, sombra disc | Rosa profundo #93615D, texto #FFFDFA, sin sombra | «Todas», el día elegido | C03 E-I01 |
| Chip sin elegir | #FFFBFB, borde 1 px #CDA697, texto ink, sombra disc | #FFFDFA, borde 1 px #C8A09D, texto Plomo Fira SemiBold 12, sin sombra | Filtros de tipo de clase | C03 |
| Pestaña activa | disco #93615D 36 px con icono blanco 20, texto ink Work Sans Bold 12 | Sin disco: icono 22 y texto Rosa profundo Fira Sans SemiBold 14 | Barra de pestañas | C02 C03 C04 E-I01 |
| Pestaña sin elegir | pestana, Work Sans Medium 12, ink | Fira Sans Medium 14, Plomo | Barra de pestañas | C02 C03 C04 E-I01 |
| Etiqueta sólida («1 lugar») | #93615D, texto #FFFBFB Work Sans Bold 12 | Rosa profundo #93615D, texto #FFFDFA Fira SemiBold 12 | Reservar | C03 |
| Etiqueta con borde («Llena») | #FFFBFB, borde #CDA697, texto ink | #FFFDFA, borde #C8A09D, texto Plomo | Reservar | C03 |
| Etiqueta sobre la tarjeta principal («En 3 días») | #FFFBFB, texto ink | #FFFDFA, texto Plomo | Inicio | C02 |
| Contador | #93615D, texto blanco Bold 12, anillo blanco 2 px | Rosa profundo, texto #FFFDFA Fira SemiBold 12, sin anillo | Campana de Inicio y Mi agenda | C02 E-I01 |
| Lugares de una fila («7 lugares ›») | Work Sans SemiBold 14, ink, flecha ink | Fira Sans Medium 14, Plomo, flecha Plomo | Reservar | C03 |
| Anillo del plan | arco #93615D, pista rosa 100 #F9E7DF | arco Rosa profundo #93615D, pista #EFE1DD | Inicio | C02 |

### Piezas

| Rol | Antes | 1.7.0 | Dónde aparece | Tableros |
|---|---|---|---|---|
| Campo de texto | #FFFBFB, borde 1 px rosa 400 #CDA697, radio 14 | #FFFDFA, borde 1 px Plomo #4A4A4A (8,73:1), radio 14 | Formularios de ambas apps | C01h |
| Círculo de iniciales | secondaryAccent #93615D, letras blancas Bold 14 | #EFE1DD, letras Plomo Fira SemiBold 14 | Inicio, listas de clientas | C02 |
| Disco de icono | rosa 100 #F9E7DF | #EFE1DD | Accesos rápidos, filas con icono | C02 |
| Iconos y flechas | ink #93615D | Plomo #4A4A4A; Rosa profundo solo en la pestaña activa | Ambas apps | C02 C03 C04 E-I01 |
| Sombras | button, card, hero, disc, footer, sheet, toast (rgba 147,97,93) y las fijas de plan-cards y trainer-roster | Ninguna; solo la barra de pestañas conserva la suya en rgba(74,74,74,.55) | Ambas apps | C01h C02 C03 C04 E-I01 |

### Letras

| Rol | Antes | 1.7.0 | Dónde aparece | Tableros |
|---|---|---|---|---|
| Serif | Lora Medium (Lora_500Medium) | Oranienbaum Regular desde 30 px; Crimson Pro SemiBold debajo | fonts.ts, type-scale.ts | C02 C03 C04 E-I01 |
| Sans | Work Sans 400 / 500 / 600 / 700 | Fira Sans 400 / 500 / 500 / 600; Bold 700 solo en el botón principal | fonts.ts, type-scale.ts | C01h C02 C03 C04 E-I01 |

## Open questions for the owner

These roles do not appear on the five approved boards or the system board, so the table does not decide them. Each «Propuesta» is only what the 344 rule would give.

1. **Franja de cabecera** (Cabeceras con franja). Antes: band, rosa 200 #E7CCBF. Propuesta: Rosa empolvado #DABDB8.
2. **Bloque medio (texto blanco grande)** (Bloques secundarios). Antes: medio, rosa 500 #B78380. Propuesta: igual que la tarjeta principal (#DABDB8, texto Plomo), porque el único acento es Rosa profundo y Palo de rosa no se usa.
3. **Panel de detalle en tablet (lista y detalle lado a lado)** (Tablet y tablet Android). Antes: card #FFFBFB con borde y sombra. Propuesta: plano como las tarjetas, separado por una línea #EFE1DD.
4. **Destacado** (Montos y frases destacadas). Antes: destacado, Work Sans Bold 19. Propuesta: Fira Sans SemiBold 19.
5. **Título de bloque** (Títulos de hojas y bloques). Antes: titulo-bloque, Lora Medium 22. Propuesta: Crimson Pro SemiBold 24.
6. **Cifra grande** (Montos grandes (pagos, sueldos)). Antes: cifra-grande, Lora Medium 34. Propuesta: Oranienbaum 38.
7. **Texto de ejemplo en un campo vacío** (Campos vacíos). Antes: Work Sans Italic 14, ink. Propuesta: Fira Sans Italic 14, Plomo.
8. **Pie de Perfil** (Perfil (clienta y staff)). Antes: pie y enlace-pie 12, texto-pie #8A5B57 sobre Fondo. Propuesta: Fira Sans 12, Plomo #4A4A4A (8,29:1 sobre Marfil), enlace sin subrayado.
9. **Botón grande con borde** (Acciones secundarias de página). Antes: outlined-button: borde rosa 400, texto ink Work Sans Bold 16. Propuesta: borde 1,5 px Rosa profundo, texto Rosa profundo Fira Sans Bold 19, como el botón principal.
10. **Acción destructiva** (Perfil, confirmación de cierre). Antes: destructivo #A04640, texto blanco. Propuesta: se queda #A04640 (fuera del Brand Book, solo «Cerrar sesión»).
11. **Avisos, banners y toasts** (Avisos, sin conexión, deshacer). Antes: primaryTint rosa 50 sobre blanco, contorno rosa 200; sombra toast. Propuesta: #FFFDFA con línea #EFE1DD, texto Plomo, sin sombra.
12. **Deshabilitado** (Botones y opciones sin acción). Antes: rosa 50 con contorno rosa 400, texto ink, con su motivo. Propuesta: Marfil con contorno #C8A09D, texto Plomo, con su motivo.
13. **Campo con error** (Formularios). Antes: error = ink; errorSurface rosa 50; contorno rosa 400. Propuesta: texto y borde Plomo, el error dicho con palabras.
14. **Barras de tipo de clase** (Calendarios y agendas). Antes: Reformer ink #93615D, Mat rosa 300 #DAB9AB, Cadillac rosa 500 #B78380, otra rosa 400 #CDA697. Propuesta: Reformer Rosa profundo, Mat Arena #D8C9BB, Cadillac Rosa empolvado #DABDB8, otra #C8A09D.
15. **Fundido de la ilustración en la tarjeta principal** (Tarjeta principal). Antes: main-card.tsx: rgba(147,97,93,1 → 0). Propuesta: sin fundido, como en los tableros (tarjeta plana).
16. **Bordes blancos translúcidos sobre la tarjeta principal** (Staff: sueldo, asistencia). Antes: rgba(255,251,251,.75 / .55 / .14): pay-salary-hero, attendance-choice, pending-attendance-card. Propuesta: borde 1 px Plomo y relleno #FFFDFA, porque el blanco no se ve sobre #DABDB8.
17. **Velo detrás de una hoja** (Hojas y diálogos). Antes: scrim rgba(147,97,93,.5). Propuesta: rgba(74,74,74,.5).
18. **Cerrar una hoja (×)** (Cabecera de hoja). Antes: rgba(147,97,93,.7). Propuesta: Plomo #4A4A4A.
19. **Visor de promociones** (Promociones (clienta)). Antes: fondo #1E1716, controles #FFFBFB. Propuesta: se queda oscuro #1E1716, controles #FFFDFA.

## Phase 2, after the owner's answers

- Every board in `design/` (client and staff; phone, tablet and Android tablet) moves to 1.7.0 through the generator, following this table exactly.
- An automated check compares every board against the table, not a sample.
- Deferred behaviour stays out: one-tap booking, «Reservada ✓» with «Deshacer», «¡Listo!» and the haptic (344i).
