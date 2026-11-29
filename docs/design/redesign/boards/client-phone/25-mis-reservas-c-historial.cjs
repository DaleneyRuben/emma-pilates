// «Mis reservas» · Historial (apps/client-mobile/src/booking/class-history-tab.tsx, packages/mobile-core/src/history/
// class-history-list.tsx and class-history-groups.ts): the summary «Has asistido a · N clases desde <mes>» as the main card, then
// one list per month with its count. The code shows only attended classes, so a row carries no outcome label.
const K = require('./25-mis-reservas-0-piezas.cjs');
const { P, S, h, tx, page } = K;
const board = K.board('Mis reservas · historial');
const hist = (body) => page(body, { hist: true });

// The summary: the lead, then the figure as the card's title; the illustration stays in the right third.
const resumen = (text) => h('div', { style: `${P.HERO}padding:18px 20px 20px;display:flex;flex-direction:column;gap:4px;min-height:92px;box-sizing:border-box;justify-content:center`, 'data-c': 'tarjeta-principal' },
  P.fig('cobra_w.png', { w: 150, top: 2, right: -34 }), tx('compacto', 'Has asistido a', 'position:relative'), tx('titulo-seccion', text, 'position:relative;max-width:270px'));
// A month: «Noviembre 2026» with its count, and the classes with the date and the hour first.
const cls = (top, type, trainer, branch = 'Achumani') => ({ type, top, title: type, sub: `${trainer} · ${branch}` });
const mes = (heading, list) => [P.sec(heading, `${list.length} ${list.length === 1 ? 'clase' : 'clases'}`), P.rows(list)];
const NOV = [cls('mié 25 nov · 09:00', 'Mat Pilates', 'Daniela Ortiz'), cls('lun 23 nov · 18:30', 'Reformer Pilates', 'Camila Rojas')];
const OCT = [cls('vie 30 oct · 09:00', 'Cadillac', 'Daniela Ortiz'), cls('mar 27 oct · 18:30', 'Reformer Pilates', 'Andrea Suárez'), cls('jue 22 oct · 09:00', 'Mat Pilates', 'Daniela Ortiz')];

const lista = (summary) => hist([resumen(summary), mes('Noviembre 2026', NOV), mes('Octubre 2026', OCT)]);
const una = hist([resumen('1 clase desde noviembre'), mes('Noviembre 2026', NOV.slice(0, 1))]);
// The code's empty history is one sentence, with no next step of its own.
const vacio = hist(S.empty({ fig: 'cobra.png', title: 'Todavía no tomaste clases' }));
const cargando = hist(h('div', { style: 'display:flex;flex-direction:column;gap:10px', role: 'status', 'aria-label': 'Cargando historial', 'data-c': 'cargando' }, S.boneHero(92), S.bone(150, 18, 8, 'margin-top:6px'), S.boneList(2), S.bone(130, 18, 8, 'margin-top:6px'), S.boneList(2)));
const error = hist(S.error({ icon: 'alert', text: 'No pudimos cargar tu historial.', retry: 'Reintentar', retryKind: 'solid' }));

module.exports = [
  board('C05d-historial.dc.html', 'C05d · Historial', lista('37 clases desde marzo')),
  board('C05d2-historial-cargando.dc.html', 'C05d2 · Historial · cargando', cargando, ['CP-B-52']),
  board('C05d3-historial-error.dc.html', 'C05d3 · Historial · error al cargar', error, ['CP-B-53']),
  board('C05d4-historial-dos-anos.dc.html', 'C05d4 · Historial que abarca dos años', lista('37 clases desde marzo de 2025'), ['CP-B-54']),
  board('C05d5-historial-una-clase.dc.html', 'C05d5 · Historial · una sola clase', una, ['CP-B-55']),
  board('C05e-historial-vacio.dc.html', 'C05e · Historial vacío', vacio),
];
