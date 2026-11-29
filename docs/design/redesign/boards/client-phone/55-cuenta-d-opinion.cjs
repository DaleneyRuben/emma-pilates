// «Envíanos tu opinión» (packages/mobile-core/src/account/feedback-screen.tsx, use-send-feedback.ts): the form (the lead, «TIPO»
// with its three choices sharing the row, «Comentario» with its minimum and counter), «Enviar comentario» at the end of the form
// (always on; a tap marks what is missing), the failure box above it, and «Comentario enviado» under the same title.
// Icons only where the code draws one: the missing type and the failure box carry the alert; the short comment's line does not.
// The counter counts the characters as typed (`text.length`).
const K = require('./55-cuenta-0-piezas.cjs');
const { L, P, C, RADIO, h, tx, icon, tarea, tarjeta, linea, estado } = K;

const board = K.board('Cuenta · envíanos tu opinión');
const TIPOS = ['Problema', 'Sugerencia', 'Otro'];
const TEXTO = 'Me gustaría poder ver la lista de espera desde Inicio.';

// The type: selected = rosa profundo fill; while it is missing every choice takes the 2 pt outline and the line under says why.
const tipo = (on, missing) => h('div', { style: 'display:flex;flex-direction:column;gap:8px', role: 'radiogroup', 'aria-label': 'Tipo' }, tx('etiqueta', 'Tipo'),
  h('div', 'display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px', TIPOS.map((t, i) => h('a', { style: `display:flex;align-items:center;justify-content:center;min-height:44px;border-radius:999px;box-sizing:border-box;text-decoration:none;${i === on ? `background:${C.r600};color:${C.blanco};border:1.5px solid ${C.r600}` : `background:${C.blanco};color:${C.r600};border:${missing ? 2 : 1.5}px solid ${missing ? C.r600 : C.r400}`}`, href: '#', role: 'radio', 'aria-checked': i === on ? 'true' : 'false', 'data-sel': i === on ? '1' : undefined }, tx('compacto', t)))),
  missing && h('span', { style: 'display:flex;align-items:center;gap:8px', role: 'alert' }, icon('alert', 16), tx('titulo-fila', 'Elige el tipo de comentario')));
const comentario = (text, short, focus) => h('div', 'display:flex;flex-direction:column;gap:8px',
  h('label', { style: 'display:flex;flex-direction:column;gap:6px', 'data-c': 'campo' }, tx('compacto-600', 'Comentario'),
    h('span', `display:block;min-height:160px;padding:12px 14px;box-sizing:border-box;border-radius:${RADIO.celda}px;background:${C.blanco};border:${focus ? 2 : 1}px solid ${focus ? C.r600 : C.r400}`, tx('cuerpo', text || 'Escribe aquí tu comentario', text ? '' : 'font-style:italic'))),
  h('div', 'display:flex;justify-content:space-between;gap:8px', tx('secundario', 'Mínimo 10 caracteres.'), tx('secundario', `${(text || '').length} / 2000`)),
  short && linea('Escribe al menos 10 caracteres.'));
// The failure above the button: the alert and the sentence on the soft box (failureBox).
const caja = (text) => h('div', { style: `display:flex;align-items:flex-start;gap:10px;padding:10px 14px;border-radius:${RADIO.celda}px;background:${C.r50};border:1.5px solid ${C.r400}`, role: 'alert' }, icon('alert', 18, 'currentColor', 'margin-top:2px'), tx('cuerpo', text, 'flex:1;min-width:0'));
// opinion({ on, text, missing, short, failure, off, scroll, end, keyboard, focus })
const opinion = (o = {}) => tarea({ title: 'Envíanos tu opinión', scroll: o.scroll, end: o.end, keyboard: o.keyboard,
  body: [tarjeta([tx('cuerpo', 'Cuéntanos qué falló o qué mejorarías. Lo lee el equipo de Emma Pilates Studio.'), tipo(o.on, o.missing), comentario(o.text, o.short, o.focus)], 12),
    h('div', { style: 'display:flex;flex-direction:column;gap:8px;margin-top:4px', 'data-c': 'pie-de-accion' }, o.failure && caja(o.failure), P.btn('Enviar comentario', o.off ? { kind: 'off' } : { href: L.gracias }))] });

const gracias = tarea({ title: 'Envíanos tu opinión', body: estado({ icon: 'check', title: '¡Gracias por tu comentario!', note: 'Lo recibió el equipo de Emma Pilates Studio y lo vamos a revisar.', action: 'Volver al perfil' }) });

module.exports = [
  board(L.opinion, 'C25 · Envíanos tu opinión', opinion({ on: 1, text: TEXTO })),
  board('C25a-enviar-comentarios-vacio.dc.html', 'C25a · Envíanos tu opinión · al llegar, sin tipo ni comentario', opinion(), ['CP-D-64']),
  board(L.gracias, 'C25b · Comentario enviado', gracias, ['CP-D-68']),
  board('C25c-enviar-comentarios-falta-tipo.dc.html', 'C25c · Envíanos tu opinión · falta el tipo', opinion({ text: TEXTO, missing: true })),
  board('C25d-enviar-comentarios-teclado.dc.html', 'C25d · Envíanos tu opinión · teclado abierto', opinion({ on: 1, text: TEXTO, focus: true, end: true, keyboard: true })),
  board('C25e-enviar-comentarios-limite.dc.html', 'C25e · Envíanos tu opinión · límite del día', opinion({ on: 1, text: TEXTO, failure: 'Ya enviaste 10 comentarios hoy. Puedes enviar otro mañana.', off: true })),
  board('C25f-enviar-comentarios-muy-corto.dc.html', 'C25f · Envíanos tu opinión · comentario demasiado corto', opinion({ on: 1, text: 'Muy buena', short: true }), ['CP-D-65']),
  board('C25g-enviar-comentarios-no-pudimos-enviar.dc.html', 'C25g · Envíanos tu opinión · no pudimos enviar tu comentario', opinion({ on: 1, text: TEXTO, failure: 'No pudimos enviar tu comentario. Inténtalo de nuevo.' }), ['CP-D-66']),
  board('C25h-enviar-comentarios-viendo-como-otra-persona.dc.html', 'C25h · Envíanos tu opinión · viendo la app como otra persona', opinion({ on: 1, text: TEXTO, failure: 'Mientras ves la app como otra persona no puedes enviar comentarios.' }), ['CP-D-67']),
];
