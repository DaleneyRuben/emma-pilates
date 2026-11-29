// Checkpoint sample · «Envíanos tu opinión» on a tablet (25T, CT-A-4).
// feedback-screen.tsx:161-226: the form scrolls in `styles.form`, which spreads `column` = { alignSelf: 'center', maxWidth: 560 }
// («Prompts 25 and S27: a 560 pt column on the tablet»), so on a tablet the card and the button sit in a centred 560 column under the
// band. The inventory row says the code has no tablet column; the code on this branch does. A task route: back «Perfil», no tab bar.
// The form is the phone board C25's (55-cuenta-d-opinion.cjs), rebuilt here because that module exports only its boards: the lead,
// «TIPO» with its three choices sharing the row, «Comentario» with its minimum and counter, «Enviar comentario» ending the form.
const M = require('./10-muestra-0-piezas.cjs');
const A = require('../client-phone/55-cuenta-0-piezas.cjs');
const { P, C, RADIO, h, tx, tarea, columna } = M;

const TIPOS = ['Problema', 'Sugerencia', 'Otro'];
const TEXTO = 'Me gustaría poder ver la lista de espera desde Inicio.';
const tipo = (on) => h('div', { style: 'display:flex;flex-direction:column;gap:8px', role: 'radiogroup', 'aria-label': 'Tipo' }, tx('etiqueta', 'Tipo'),
  h('div', 'display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px', TIPOS.map((t, i) => h('a', { style: `display:flex;align-items:center;justify-content:center;min-height:44px;border-radius:999px;box-sizing:border-box;text-decoration:none;${i === on ? `background:${C.r600};color:${C.blanco};border:1.5px solid ${C.r600}` : `background:${C.blanco};color:${C.r600};border:1.5px solid ${C.r400}`}`, href: '#', role: 'radio', 'aria-checked': i === on ? 'true' : 'false', 'data-sel': i === on ? '1' : undefined }, tx('compacto', t)))));
const comentario = (text) => h('div', 'display:flex;flex-direction:column;gap:8px',
  h('label', { style: 'display:flex;flex-direction:column;gap:6px', 'data-c': 'campo' }, tx('compacto-600', 'Comentario'),
    h('span', `display:block;min-height:160px;padding:12px 14px;box-sizing:border-box;border-radius:${RADIO.celda}px;background:${C.blanco};border:1px solid ${C.r400}`, tx('cuerpo', text))),
  h('div', 'display:flex;justify-content:space-between;gap:8px', tx('secundario', 'Mínimo 10 caracteres.'), tx('secundario', `${text.length} / 2000`)));

const opinion = tarea({ title: 'Envíanos tu opinión', back: 'Perfil', href: '18T-perfil.dc.html', body: columna(560, [
  A.tarjeta([tx('cuerpo', 'Cuéntanos qué falló o qué mejorarías. Lo lee el equipo de Emma Pilates Studio.'), tipo(1), comentario(TEXTO)], 12),
  h('div', { style: 'display:flex;flex-direction:column;gap:8px;margin-top:4px', 'data-c': 'pie-de-accion' }, P.btn('Enviar comentario', { href: '25Tb-comentario-enviado.dc.html' }))]) });

const board = M.board('Muestra tablet · formulario');
module.exports = [
  board('25T-envianos-tu-opinion.dc.html', '25T · Envíanos tu opinión', opinion, { repoName: '25T Enviar Comentarios (Tablet).dc.html', covers: ['CT-A-4'] }),
];
