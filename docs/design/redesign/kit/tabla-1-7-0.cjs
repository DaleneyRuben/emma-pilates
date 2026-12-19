// Follow-up 344j: the table of equivalences for release 1.7.0, one row per role, shared by both apps (client and staff, phone,
// tablet and Android tablet). «Antes» is today's token in packages/mobile-core/src/ui (tokens.ts, type-scale.ts, fonts.ts) or a
// hard-coded value; «1.7.0» is what the approved 344i boards (and the 344i system board) draw for that role.
// fuente: 'tablero' = the value is read from the approved boards; 'abierta' = the role is not on them, so it is an open question
// for the owner and nothing is decided (the «propuesta» is only what the 344 rule would give, for her to accept or change).
// marca.cjs draws it as the «Tabla de cambios» board; the phase 2 conversion and its check read it.
const T = [
  // --- Colours and surfaces ---
  { grupo: 'Fondos y superficies', rol: 'Fondo de pantalla', antes: 'background, rosa 50 #FEF6F2; manchas rosa 200 #E7CCBF', nuevo: 'Marfil #FAF7F2; mancha arriba a la derecha Rosa empolvado (rgba 218,189,184), abajo a la izquierda Arena (rgba 216,201,187), más grandes', donde: 'Todas las pantallas', fuente: 'tablero', tableros: 'C01h C02 C03 C04 E-I01' },
  { grupo: 'Fondos y superficies', rol: 'Tarjeta blanca (listas, datos, plan, sobre la clase)', antes: 'card #FFFBFB, borde 1 px rosa 100 #F9E7DF, radio 20, sombra card', nuevo: 'Sin caja: transparente sobre Marfil, línea #EFE1DD arriba y abajo, radio 0, sin sombra, relleno 12 px vertical', donde: 'Listas, Detalle, Inicio, Agenda', fuente: 'tablero', tableros: 'C02 C03 C04 E-I01' },
  { grupo: 'Fondos y superficies', rol: 'Hoja (acceso, formularios, confirmaciones)', antes: 'card #FFFBFB, sombra floating', nuevo: '#FFFDFA, sin sombra', donde: 'Iniciar sesión y toda hoja', fuente: 'tablero', tableros: 'C01h' },
  { grupo: 'Fondos y superficies', rol: 'Tarjeta principal (y tarjeta de hora en Detalle)', antes: 'emphasis #93615D con degradado #9C6864 → #93615D, radio 24, sombra hero, texto blanco, ilustración blanca', nuevo: 'Rosa empolvado #DABDB8 plano, radio 24, sin sombra, texto Plomo #4A4A4A (5,04:1), ilustración en su línea Rosa profundo', donde: 'Inicio, Detalle de clase, Mi agenda', fuente: 'tablero', tableros: 'C02 C04 E-I01' },
  { grupo: 'Fondos y superficies', rol: 'Accesos rápidos', antes: 'card #FFFBFB, borde #F9E7DF, radio 20, sombra card; disco rosa 100 #F9E7DF', nuevo: 'Caja #DABDB8 plana, radio 20, sin borde ni sombra; disco #EFE1DD; texto Plomo Fira 500 14', donde: 'Inicio', fuente: 'tablero', tableros: 'C02' },
  { grupo: 'Fondos y superficies', rol: 'Barra de pestañas', antes: '#FFFBFB, borde #F9E7DF, sombra rgba(147,97,93,.55); fundido #FEF6F2', nuevo: '#FFFDFA, borde #EFE1DD, sombra rgba(74,74,74,.55) (la única sombra); fundido #FAF7F2', donde: 'Todas las pantallas con pestañas', fuente: 'tablero', tableros: 'C02 C03 C04 E-I01' },
  { grupo: 'Fondos y superficies', rol: 'Línea divisoria', antes: 'hairline / divider, rosa 100 #F9E7DF', nuevo: '#EFE1DD, 1 px, de borde a borde en las listas', donde: 'Listas y secciones', fuente: 'tablero', tableros: 'C02 C03 C04 E-I01' },
  { grupo: 'Fondos y superficies', rol: 'Contorno suave (casilla de día sin elegir)', antes: 'rule / borderSoft, rosa 200 #E7CCBF', nuevo: 'Rosa empolvado #DABDB8', donde: 'Tira de días', fuente: 'tablero', tableros: 'C03 E-I01' },
  { grupo: 'Fondos y superficies', rol: 'Blanco de piezas (chips, casillas, campos, brillo de imagen)', antes: 'white #FFFBFB', nuevo: '#FFFDFA', donde: 'Ambas apps', fuente: 'tablero', tableros: 'C01h C02 C03 E-I01' },
  { grupo: 'Fondos y superficies', rol: 'Franja de cabecera', antes: 'band, rosa 200 #E7CCBF', nuevo: 'Propuesta: Rosa empolvado #DABDB8', donde: 'Cabeceras con franja', fuente: 'abierta' },
  { grupo: 'Fondos y superficies', rol: 'Bloque medio (texto blanco grande)', antes: 'medio, rosa 500 #B78380', nuevo: 'Propuesta: igual que la tarjeta principal (#DABDB8, texto Plomo), porque el único acento es Rosa profundo y Palo de rosa no se usa', donde: 'Bloques secundarios', fuente: 'abierta' },
  { grupo: 'Fondos y superficies', rol: 'Panel de detalle en tablet (lista y detalle lado a lado)', antes: 'card #FFFBFB con borde y sombra', nuevo: 'Propuesta: plano como las tarjetas, separado por una línea #EFE1DD', donde: 'Tablet y tablet Android', fuente: 'abierta' },

  // --- Text ---
  { grupo: 'Texto', rol: 'Tinta de todo texto', antes: 'ink #93615D', nuevo: 'Plomo cálido #4A4A4A', donde: 'Ambas apps', fuente: 'tablero', tableros: 'C01h C02 C03 C04 E-I01' },
  { grupo: 'Texto', rol: 'Título de página', antes: 'titulo-pagina, Lora Medium 30', nuevo: 'Oranienbaum 34', donde: 'Saludo, Reservar, Hola', fuente: 'tablero', tableros: 'C02 C03 E-I01' },
  { grupo: 'Texto', rol: 'Hora grande', antes: 'hora-grande, Lora Medium 48', nuevo: 'Oranienbaum 54', donde: 'Detalle de clase', fuente: 'tablero', tableros: 'C04' },
  { grupo: 'Texto', rol: 'Título de sección y cifra', antes: 'titulo-seccion y cifra, Lora Medium 24', nuevo: 'Crimson Pro SemiBold 26', donde: 'Detalle («Mat Pilates»), plan («35»)', fuente: 'tablero', tableros: 'C02 C04' },
  { grupo: 'Texto', rol: 'Hora de la tarjeta principal', antes: 'Lora Medium 24', nuevo: 'Crimson Pro SemiBold 28 (excepción 344e: la hora se lee primero)', donde: 'Inicio, Mi agenda', fuente: 'tablero', tableros: 'C02 E-I01' },
  { grupo: 'Texto', rol: 'Título de lista y número de día', antes: 'titulo-lista, Lora Medium 18', nuevo: 'Crimson Pro SemiBold 20', donde: '«Accesos rápidos», «Martes 1 de diciembre», tira de días', fuente: 'tablero', tableros: 'C02 C03 E-I01' },
  { grupo: 'Texto', rol: 'Hora en una lista', antes: 'Lora Medium 18', nuevo: 'Crimson Pro SemiBold 22 (excepción 344e)', donde: 'Reservar, Mi agenda', fuente: 'tablero', tableros: 'C03 E-I01' },
  { grupo: 'Texto', rol: 'Título de fila', antes: 'titulo-fila, Work Sans SemiBold 16', nuevo: 'Fira Sans Medium 16', donde: 'Plan, «Sobre la clase»', fuente: 'tablero', tableros: 'C02 C04' },
  { grupo: 'Texto', rol: 'Cuerpo', antes: 'cuerpo, Work Sans Regular 15', nuevo: 'Fira Sans Regular 15', donde: 'Textos largos; descripción de la clase (antes 14, sube a 15 por 344f)', fuente: 'tablero', tableros: 'SYS-marca C04' },
  { grupo: 'Texto', rol: 'Compacto', antes: 'compacto, Work Sans Regular 14', nuevo: 'Fira Sans Regular 14', donde: 'Líneas de la tarjeta, datos', fuente: 'tablero', tableros: 'C02 C04 E-I01' },
  { grupo: 'Texto', rol: 'Compacto fuerte (nombre en fila, etiqueta de campo, volver)', antes: 'compacto-600, Work Sans SemiBold 14', nuevo: 'Fira Sans Medium 14', donde: '«Cadillac», «Correo electrónico», «‹ Reservar»', fuente: 'tablero', tableros: 'C01h C03 C04 E-I01' },
  { grupo: 'Texto', rol: 'Secundario', antes: 'secundario, Work Sans Regular 13', nuevo: 'Fira Sans Regular 14 (344f)', donde: '«Daniela Ortiz · 50 min», avisos cortos', fuente: 'tablero', tableros: 'C02 C03 E-I01' },
  { grupo: 'Texto', rol: 'Etiqueta en mayúsculas (eyebrow)', antes: 'etiqueta, Work Sans Bold 12, mayúsculas', nuevo: 'Fira Sans SemiBold 14, mayúsculas (344f), Plomo', donde: '«Tu próxima clase», «Próxima», rol del staff', fuente: 'tablero', tableros: 'C02 E-I01' },
  { grupo: 'Texto', rol: 'Pastilla (chips, nombres de día, contadores, etiquetas)', antes: 'pastilla, Work Sans Bold 12', nuevo: 'Fira Sans SemiBold 12 (mantiene 12 para no cambiar la forma)', donde: 'Chips, tira de días, contadores', fuente: 'tablero', tableros: 'C02 C03 E-I01' },
  { grupo: 'Texto', rol: 'Destacado', antes: 'destacado, Work Sans Bold 19', nuevo: 'Propuesta: Fira Sans SemiBold 19', donde: 'Montos y frases destacadas', fuente: 'abierta' },
  { grupo: 'Texto', rol: 'Título de bloque', antes: 'titulo-bloque, Lora Medium 22', nuevo: 'Propuesta: Crimson Pro SemiBold 24', donde: 'Títulos de hojas y bloques', fuente: 'abierta' },
  { grupo: 'Texto', rol: 'Cifra grande', antes: 'cifra-grande, Lora Medium 34', nuevo: 'Propuesta: Oranienbaum 38', donde: 'Montos grandes (pagos, sueldos)', fuente: 'abierta' },
  { grupo: 'Texto', rol: 'Texto de ejemplo en un campo vacío', antes: 'Work Sans Italic 14, ink', nuevo: 'Propuesta: Fira Sans Italic 14, Plomo', donde: 'Campos vacíos', fuente: 'abierta' },
  { grupo: 'Texto', rol: 'Pie de Perfil', antes: 'pie y enlace-pie 12, texto-pie #8A5B57 sobre Fondo', nuevo: 'Propuesta: Fira Sans 12, Plomo #4A4A4A (8,29:1 sobre Marfil), enlace sin subrayado', donde: 'Perfil (clienta y staff)', fuente: 'abierta' },

  // --- Actions ---
  { grupo: 'Acciones', rol: 'Botón principal', antes: 'primary #93615D, texto #FFFBFB Work Sans Bold 16, sombra button', nuevo: 'Rosa profundo #93615D, texto #FFFFFF Fira Sans Bold 19, sin sombra (5,11:1)', donde: 'Ambas apps', fuente: 'tablero', tableros: 'C01h C02 C04' },
  { grupo: 'Acciones', rol: 'Botón chico con borde', antes: '#FFFBFB, borde 1 px rosa 400 #CDA697, texto ink Work Sans Bold 14, sombra', nuevo: '#FFFDFA, borde 1 px #C8A09D, texto Plomo Fira Sans SemiBold 14, sin sombra', donde: '«Hoy» en Mi agenda', fuente: 'tablero', tableros: 'E-I01' },
  { grupo: 'Acciones', rol: 'Botón grande con borde', antes: 'outlined-button: borde rosa 400, texto ink Work Sans Bold 16', nuevo: 'Propuesta: borde 1,5 px Rosa profundo, texto Rosa profundo Fira Sans Bold 19, como el botón principal', donde: 'Acciones secundarias de página', fuente: 'abierta' },
  { grupo: 'Acciones', rol: 'Enlace', antes: 'enlace, Work Sans Bold 14 subrayado, ink', nuevo: 'Rosa profundo #93615D Fira Sans SemiBold, sin subrayado, del tamaño de su línea, área táctil 44 px (4,78:1 en Marfil)', donde: '«¿Olvidaste tu contraseña?», «Regístrate»', fuente: 'tablero', tableros: 'C01h' },
  { grupo: 'Acciones', rol: 'Enlace dentro de la tarjeta principal', antes: 'Work Sans Bold 14, blanco', nuevo: 'Plomo Fira Sans SemiBold 14 (excepción: Rosa profundo sobre #DABDB8 da 2,91:1)', donde: '«Ver mi reserva ›», «Ver la lista»', fuente: 'tablero', tableros: 'C02 E-I01' },
  { grupo: 'Acciones', rol: 'Acción destructiva', antes: 'destructivo #A04640, texto blanco', nuevo: 'Propuesta: se queda #A04640 (fuera del Brand Book, solo «Cerrar sesión»)', donde: 'Perfil, confirmación de cierre', fuente: 'abierta' },

  // --- Selection and status ---
  { grupo: 'Selección y estados', rol: 'Elegido (chip, día, fila)', antes: '#93615D, texto #FFFBFB, sombra disc', nuevo: 'Rosa profundo #93615D, texto #FFFDFA, sin sombra', donde: '«Todas», el día elegido', fuente: 'tablero', tableros: 'C03 E-I01' },
  { grupo: 'Selección y estados', rol: 'Chip sin elegir', antes: '#FFFBFB, borde 1 px #CDA697, texto ink, sombra disc', nuevo: '#FFFDFA, borde 1 px #C8A09D, texto Plomo Fira SemiBold 12, sin sombra', donde: 'Filtros de tipo de clase', fuente: 'tablero', tableros: 'C03' },
  { grupo: 'Selección y estados', rol: 'Pestaña activa', antes: 'disco #93615D 36 px con icono blanco 20, texto ink Work Sans Bold 12', nuevo: 'Sin disco: icono 22 y texto Rosa profundo Fira Sans SemiBold 14', donde: 'Barra de pestañas', fuente: 'tablero', tableros: 'C02 C03 C04 E-I01' },
  { grupo: 'Selección y estados', rol: 'Pestaña sin elegir', antes: 'pestana, Work Sans Medium 12, ink', nuevo: 'Fira Sans Medium 14, Plomo', donde: 'Barra de pestañas', fuente: 'tablero', tableros: 'C02 C03 C04 E-I01' },
  { grupo: 'Selección y estados', rol: 'Etiqueta sólida («1 lugar»)', antes: '#93615D, texto #FFFBFB Work Sans Bold 12', nuevo: 'Rosa profundo #93615D, texto #FFFDFA Fira SemiBold 12', donde: 'Reservar', fuente: 'tablero', tableros: 'C03' },
  { grupo: 'Selección y estados', rol: 'Etiqueta con borde («Llena»)', antes: '#FFFBFB, borde #CDA697, texto ink', nuevo: '#FFFDFA, borde #C8A09D, texto Plomo', donde: 'Reservar', fuente: 'tablero', tableros: 'C03' },
  { grupo: 'Selección y estados', rol: 'Etiqueta sobre la tarjeta principal («En 3 días»)', antes: '#FFFBFB, texto ink', nuevo: '#FFFDFA, texto Plomo', donde: 'Inicio', fuente: 'tablero', tableros: 'C02' },
  { grupo: 'Selección y estados', rol: 'Contador', antes: '#93615D, texto blanco Bold 12, anillo blanco 2 px', nuevo: 'Rosa profundo, texto #FFFDFA Fira SemiBold 12, sin anillo', donde: 'Campana de Inicio y Mi agenda', fuente: 'tablero', tableros: 'C02 E-I01' },
  { grupo: 'Selección y estados', rol: 'Lugares de una fila («7 lugares ›»)', antes: 'Work Sans SemiBold 14, ink, flecha ink', nuevo: 'Fira Sans Medium 14, Plomo, flecha Plomo', donde: 'Reservar', fuente: 'tablero', tableros: 'C03' },
  { grupo: 'Selección y estados', rol: 'Anillo del plan', antes: 'arco #93615D, pista rosa 100 #F9E7DF', nuevo: 'arco Rosa profundo #93615D, pista #EFE1DD', donde: 'Inicio', fuente: 'tablero', tableros: 'C02' },
  { grupo: 'Selección y estados', rol: 'Avisos, banners y toasts', antes: 'primaryTint rosa 50 sobre blanco, contorno rosa 200; sombra toast', nuevo: 'Propuesta: #FFFDFA con línea #EFE1DD, texto Plomo, sin sombra', donde: 'Avisos, sin conexión, deshacer', fuente: 'abierta' },
  { grupo: 'Selección y estados', rol: 'Deshabilitado', antes: 'rosa 50 con contorno rosa 400, texto ink, con su motivo', nuevo: 'Propuesta: Marfil con contorno #C8A09D, texto Plomo, con su motivo', donde: 'Botones y opciones sin acción', fuente: 'abierta' },
  { grupo: 'Selección y estados', rol: 'Campo con error', antes: 'error = ink; errorSurface rosa 50; contorno rosa 400', nuevo: 'Propuesta: texto y borde Plomo, el error dicho con palabras', donde: 'Formularios', fuente: 'abierta' },
  { grupo: 'Selección y estados', rol: 'Barras de tipo de clase', antes: 'Reformer ink #93615D, Mat rosa 300 #DAB9AB, Cadillac rosa 500 #B78380, otra rosa 400 #CDA697', nuevo: 'Propuesta: Reformer Rosa profundo, Mat Arena #D8C9BB, Cadillac Rosa empolvado #DABDB8, otra #C8A09D', donde: 'Calendarios y agendas', fuente: 'abierta' },

  // --- Pieces ---
  { grupo: 'Piezas', rol: 'Campo de texto', antes: '#FFFBFB, borde 1 px rosa 400 #CDA697, radio 14', nuevo: '#FFFDFA, borde 1 px Plomo #4A4A4A (8,73:1), radio 14', donde: 'Formularios de ambas apps', fuente: 'tablero', tableros: 'C01h' },
  { grupo: 'Piezas', rol: 'Círculo de iniciales', antes: 'secondaryAccent #93615D, letras blancas Bold 14', nuevo: '#EFE1DD, letras Plomo Fira SemiBold 14', donde: 'Inicio, listas de clientas', fuente: 'tablero', tableros: 'C02' },
  { grupo: 'Piezas', rol: 'Disco de icono', antes: 'rosa 100 #F9E7DF', nuevo: '#EFE1DD', donde: 'Accesos rápidos, filas con icono', fuente: 'tablero', tableros: 'C02' },
  { grupo: 'Piezas', rol: 'Iconos y flechas', antes: 'ink #93615D', nuevo: 'Plomo #4A4A4A; Rosa profundo solo en la pestaña activa', donde: 'Ambas apps', fuente: 'tablero', tableros: 'C02 C03 C04 E-I01' },
  { grupo: 'Piezas', rol: 'Sombras', antes: 'button, card, hero, disc, footer, sheet, toast (rgba 147,97,93) y las fijas de plan-cards y trainer-roster', nuevo: 'Ninguna; solo la barra de pestañas conserva la suya en rgba(74,74,74,.55)', donde: 'Ambas apps', fuente: 'tablero', tableros: 'C01h C02 C03 C04 E-I01' },
  { grupo: 'Piezas', rol: 'Fundido de la ilustración en la tarjeta principal', antes: 'main-card.tsx: rgba(147,97,93,1 → 0)', nuevo: 'Propuesta: sin fundido, como en los tableros (tarjeta plana)', donde: 'Tarjeta principal', fuente: 'abierta' },
  { grupo: 'Piezas', rol: 'Bordes blancos translúcidos sobre la tarjeta principal', antes: 'rgba(255,251,251,.75 / .55 / .14): pay-salary-hero, attendance-choice, pending-attendance-card', nuevo: 'Propuesta: borde 1 px Plomo y relleno #FFFDFA, porque el blanco no se ve sobre #DABDB8', donde: 'Staff: sueldo, asistencia', fuente: 'abierta' },
  { grupo: 'Piezas', rol: 'Velo detrás de una hoja', antes: 'scrim rgba(147,97,93,.5)', nuevo: 'Propuesta: rgba(74,74,74,.5)', donde: 'Hojas y diálogos', fuente: 'abierta' },
  { grupo: 'Piezas', rol: 'Cerrar una hoja (×)', antes: 'rgba(147,97,93,.7)', nuevo: 'Propuesta: Plomo #4A4A4A', donde: 'Cabecera de hoja', fuente: 'abierta' },
  { grupo: 'Piezas', rol: 'Visor de promociones', antes: 'fondo #1E1716, controles #FFFBFB', nuevo: 'Propuesta: se queda oscuro #1E1716, controles #FFFDFA', donde: 'Promociones (clienta)', fuente: 'abierta' },

  // --- Fonts ---
  { grupo: 'Letras', rol: 'Serif', antes: 'Lora Medium (Lora_500Medium)', nuevo: 'Oranienbaum Regular desde 30 px; Crimson Pro SemiBold debajo', donde: 'fonts.ts, type-scale.ts', fuente: 'tablero', tableros: 'C02 C03 C04 E-I01' },
  { grupo: 'Letras', rol: 'Sans', antes: 'Work Sans 400 / 500 / 600 / 700', nuevo: 'Fira Sans 400 / 500 / 500 / 600; Bold 700 solo en el botón principal', donde: 'fonts.ts, type-scale.ts', fuente: 'tablero', tableros: 'C01h C02 C03 C04 E-I01' },
];
module.exports = { TABLA: T };
