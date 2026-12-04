// System boards of the redesign, part 3: the 36 rules every board must meet and the nine-question check.
// Source: «Opción 3: investigación y principios» (propuestas/rediseno-opcion-3/investigacion-y-principios.md, 2026-11-29).
const { C, h, tx } = require('../../kit/base.cjs');
const { page, block, W } = require('./a-fundamentos.cjs').kit;

const GROUPS = [
  ['Estructura de toda pantalla', [
    ['Mismo encabezado.', 'Título en serif arriba a la izquierda, en la misma posición en todas. La campana y el avatar van solo en el Inicio de cada app. Las pantallas de detalle llevan un botón de volver con el nombre de la pantalla anterior.', 1],
    ['Un solo botón sólido por pantalla,', 'para la acción principal. Las demás acciones son botón de contorno o enlace subrayado.', 1],
    ['Orden por importancia.', 'Primero lo que la persona vino a ver o hacer; lo esencial visible sin desplazar.', 0],
    ['Espacio seguro.', 'Se respeta la isla y la barra de estado arriba, y el indicador de inicio abajo.', 0],
    ['Barra de pestañas flotante,', 'con etiqueta en cada pestaña y la activa en un disco relleno. Bajo la barra hay un degradado para que el contenido no asome. No aparece en pantallas de detalle que se abren encima.', 1]]],
  ['Color y lectura', [
    ['Solo los cinco colores de la marca', 'y su escala. El rosa profundo es el tono más oscuro. La única excepción es el rol «Destructivo» ya aprobado.', 1],
    ['Texto pequeño solo sobre blanco o casi blanco, o blanco sobre rosa profundo.', 'Sobre rubor, tono 100 o palo de rosa solo va texto grande.', 1],
    ['Todo texto cumple AA', 'y todo icono con significado llega a 3:1. Se comprueba, no se asume.', 1],
    ['El color vive en áreas grandes:', 'el fondo con manchas suaves, la tarjeta principal, los discos de iconos y el estado seleccionado. No en rellenos de filas ni de casillas tocables.', 0],
    ['Un solo color para «seleccionado»', 'en toda la app: relleno rosa profundo con texto blanco.', 1],
    ['El estado nunca depende solo del color:', 'siempre lleva palabra o icono.', 0]]],
  ['Jerarquía y componentes', [
    ['Tarjeta principal', 'en rosa profundo con degradado suave, para lo más importante de la pantalla (la próxima clase, el total por confirmar). Máximo una por pantalla.', 1],
    ['Ilustración de pilates', 'del designer en la tarjeta principal y en los estados vacíos. Va a la derecha y se desvanece antes de tocar el texto; nunca lo cruza.', 1],
    ['Tarjetas blancas', 'con sombra leve para agrupar. Sin relieve marcado en botones.', 0],
    ['Listas verticales', 'para todo lo que puede ser más de uno: reservas, clases, pagos, clientas. Nunca carrusel con puntos, salvo uno: la única tira horizontal es la de promociones, una tarjeta a todo el ancho por vez, «1 de 3» y puntos debajo.', 0],
    ['Fila de lista:', 'miniatura ilustrada por tipo de clase o disco con iniciales, dato principal arriba, detalle abajo, estado a la derecha y flecha si abre algo.', 0],
    ['Estados en palabras y como etiqueta a la derecha:', '«7 lugares», «Llena», «Activo», «3 sin leer». Nunca entre paréntesis dentro del texto ni como fracción ambigua.', 0],
    ['Lo informativo no parece botón.', 'Los avisos son una línea con icono, sin relleno de acción ni sombra.', 0],
    ['Cada dato una sola vez.', 'No se repite el mismo número en dos visualizaciones.', 0],
    ['El avance del plan', 'va en un anillo que dice de cuánto es el total («35 de 36»).', 0],
    ['La hora es lo primero que se lee', 'en todo lo que sea una clase o una reserva.', 0],
    ['Lo que termina algo', '(cancelar, cerrar sesión, rechazar) nunca es el botón sólido; va como enlace o con el rol Destructivo, y pide confirmación.', 0]]],
  ['Estados', [
    ['Toda pantalla tiene dibujados sus estados:', 'cargando, error, vacío, y los avisos y hojas que el código muestra.', 0],
    ['Estado vacío:', 'ilustración, una frase que explica y el botón del siguiente paso.', 0],
    ['Error:', 'qué pasó y cómo seguir, sin disculpas ni vaguedad, con el botón de reintentar donde el código lo tiene.', 0],
    ['Cargando:', 'la forma de la pantalla en gris rosado, no un anillo suelto.', 0],
    ['Formularios:', 'el botón va al final del formulario, no fijo abajo; el error de cada campo va debajo del campo, con icono y texto.', 0]]],
  ['Tamaños', [
    ['Áreas de toque de 44 × 44 pt', 'como mínimo, con separación entre controles.', 1],
    ['Texto de 11 pt como mínimo;', 'el cuerpo ronda los 15 a 17 pt. Sin pesos finos. En los tableros el mínimo es 12 px.', 1],
    ['Aguanta texto ampliado:', 'las filas crecen en alto y los textos pasan a dos líneas antes que cortarse. Ningún texto queda cortado ni encimado a otro elemento.', 1]]],
  ['Tablet', [
    ['Dos columnas', 'en lugar de estirar la pantalla del teléfono: lista a la izquierda y detalle a la derecha, o datos a la izquierda y opciones a la derecha.', 0],
    ['La selección queda marcada', 'en la lista cuando el detalle está al lado.', 0],
    ['Se toma del celular', 'todo aviso o error que en tablet sale igual; no se redibuja.', 0]]],
  ['Privacidad y marca', [
    ['Una clienta nunca ve iniciales ni datos de otras clientas.', 'El equipo sí los ve, porque es su trabajo.', 0],
    ['«Emma Pilates Studio» completo,', 'sin lema.', 0],
    ['Los textos son los del código.', 'El rediseño cambia el aspecto, no las palabras ni lo que cada pantalla hace.', 0]]],
];
const QUESTIONS = ['¿Se entiende en dos segundos qué es lo importante?', '¿Hay exactamente un botón sólido?', '¿Todo texto pasa AA y ningún texto pequeño está sobre un tono medio?', '¿Ningún texto está cortado ni encimado, y la ilustración no cruza texto?', '¿Lo que parece tocable lo es, y lo informativo no parece botón?', '¿El estado seleccionado y las etiquetas son los del sistema?', '¿El encabezado y la barra de pestañas son los mismos que en las demás pantallas?', '¿El texto coincide con el del código?', '¿Cabe lo esencial sin desplazar, y con texto ampliado no se rompe?'];

let n = 0;
const rule = ([lead, rest, auto]) => { n += 1; return h('div', `display:grid;grid-template-columns:40px 1fr 150px;gap:14px;align-items:start;padding:12px 0;border-top:1px solid ${C.r100}`, tx('titulo-lista', String(n)), h('p', "font-family:'Work Sans',sans-serif;font-size:15px;font-weight:400;line-height:1.45;margin:0", `<b style="font-weight:700">${lead}</b> ${rest}`), auto ? h('span', `display:inline-flex;align-items:center;justify-self:end;height:26px;padding:0 10px;border-radius:999px;border:1px solid ${C.r400};background:${C.blanco}`, tx('pastilla', 'La mide el revisor')) : h('span')); };
const reglas = page('Reglas del rediseño', 'Las 36 reglas que cada tablero debe cumplir, tal como salen de la investigación con que se propuso la opción 3 (NN/g, WCAG 2.2 AA, guías de Apple, Laws of UX). Si dos reglas chocan en una pantalla, manda este orden: lectura y accesibilidad, luego claridad, luego consistencia, luego vida visual. Donde una regla choca con lo que el código hace hoy, no se cambia lo que la pantalla hace: se resuelve con jerarquía visual y se anota como decisión abierta.', [
  ...GROUPS.map(([title, rules]) => block(title, null, h('div', 'display:flex;flex-direction:column', rules.map(rule)))),
  block('Comprobación por tablero', 'Nueve preguntas antes de dar un tablero por terminado. Los que no la pasan se anotan en docs/design/redesign-coverage.md con el motivo.', h('div', 'display:flex;flex-direction:column', QUESTIONS.map((q, i) => h('div', `display:grid;grid-template-columns:40px 1fr;gap:14px;padding:11px 0;border-top:1px solid ${C.r100}`, tx('titulo-lista', String(i + 1)), tx('cuerpo', q))))),
  block('Lo que quedó abierto', null, h('div', 'display:flex;flex-direction:column;gap:10px', [
    tx('cuerpo', 'Gris carbón para el texto. El designer lo usa y se lee mejor (9,5:1 contra 5:1), pero rompe la regla de que el rosa profundo sea el tono más oscuro. El sistema respeta la regla; cambiarla es decisión de la dueña.'),
    tx('cuerpo', 'Dos ideas que la app no tiene hoy y que la dueña aprobó el 2026-12-01: la etiqueta «1 lugar» y el punto bajo los días con reserva, en todo Reservar. «Ver más» en la promoción se descartó.'),
    tx('cuerpo', 'Nada de esto se probó con clientas. Es revisión experta contra reglas publicadas.')])),
]);

module.exports = [{ file: 'SYS-rediseno-4-reglas.dc.html', title: 'Rediseño · 4 Reglas y comprobación por tablero', w: W, h: 4080, html: reglas, section: 'Sistema del rediseño' }];
