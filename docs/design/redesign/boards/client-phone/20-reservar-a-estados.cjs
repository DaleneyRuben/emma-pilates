// Reservar: the boards that already existed (C03a–C03g), redrawn. Copy is the code's: browse-parts.tsx (loading, error, day heading),
// browse-empty-state.tsx, browse-filters.tsx (branch list), other-date-sheet.tsx, browse-week-notice.tsx and frozen-day.tsx.
// Today is Friday 27 November 2026; Monday 30 starts another week, so its notice says «Esa semana».
const K = require('./20-reservar-0-piezas.cjs');
const { P, S, h, tx, icon, C, RADIO, page, list, cell, L } = K;
const board = K.board('Reservar');

// --- Cargando y error ---------------------------------------------------
// Loading draws the shape of the list (rule 26); the app's accessibility label is «Cargando clases».
const cargando = page({ body: h('div', { style: 'display:flex;flex-direction:column;gap:10px', role: 'status', 'aria-label': 'Cargando clases' }, h('div', 'display:flex;justify-content:space-between;margin-top:6px', S.bone(190, 20), S.bone(60, 16)), S.boneList(4)) });
const error = page({ body: S.error({ icon: 'alert', text: 'No pudimos cargar las clases.', retry: 'Reintentar', retryKind: 'solid' }) });

// --- Vacíos -------------------------------------------------------------
const vacio = (o) => S.empty({ fig: o.fig || 'side.png', figW: o.figW, title: o.title, text: o.text, action: o.action && P.btn(o.action, { href: L.reservar }), extra: o.link && P.link(o.link) });
const OTRO = 'Prueba otro día o mira todas las clases de este día.';
const filtroVacio = page({ days: { on: 28 }, chip: 2, body: vacio({ title: 'El sábado no hay Mat Pilates', text: OTRO, action: 'Ver todas las clases', link: 'Ver el lunes 30' }) });
const diaVacio = page({ days: { on: 29 }, body: vacio({ title: 'Este día no hay clases', text: 'Elige otro día de la semana para reservar.', action: 'Ver el lunes 30' }) });

// --- Hoja «Elige otra fecha» --------------------------------------------
// The booking window is wider than a week here (14 days), so the strip ends in «Otra» and the sheet holds the later days.
const LATER = [['jue', 3], ['vie', 4], ['sáb', 5], ['dom', 6], ['lun', 7], ['mar', 8], ['mié', 9], ['jue', 10]];
const fechas = (on) => h('div', 'display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:6px', LATER.map(([l, n]) => cell({ l, n, on: n === on })).map((c) => c.replace('box-shadow:', `border:1px solid ${C.r400};box-shadow:`)));
const otraFecha = page({ days: { on: 27, other: true }, body: list('Viernes 27 de noviembre', '4 clases'), over: S.sheet({ title: 'Elige otra fecha', body: fechas(), actions: [P.link('Cerrar', { href: L.reservar })] }) });

// --- Lista de sucursales ------------------------------------------------
// The list opens on a white card under the header's block; the chosen branch is marked by its tick. The week's notice stays (audit row 21).
const check = (on) => h('span', `width:22px;height:22px;border-radius:11px;box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;${on ? `background:${C.r600};color:${C.blanco}` : `border:1.5px solid ${C.r500}`}`, on && icon('check', 14));
const sucursal = (name, address, on) => h('a', { style: `display:flex;align-items:center;gap:12px;min-height:48px;padding:8px 0;text-decoration:none;color:${C.r600}`, href: L.reservar, 'data-sel-marca': on ? '1' : undefined },
  h('span', 'flex:1;min-width:0;display:flex;flex-direction:column;gap:1px', tx('titulo-fila', name), tx('secundario', address)), check(on));
const sucursales = P.card([tx('etiqueta', 'Elige una sucursal'), h('div', 'height:4px'), sucursal('Achumani', 'Calle 10 de Achumani', true), h('div', `height:1px;background:${C.r100}`), sucursal('Norte', 'Av. Norte 123', false)], 'padding:14px 14px 6px;display:flex;flex-direction:column', { 'data-c': 'lista-de-sucursales' });
const elegirSucursal = page({ sheet: sucursales, body: list('Viernes 27 de noviembre', '2 clases', K.DAY.slice(0, 2)) });

// --- Variantes del aviso semanal ----------------------------------------
// weekNoticeLine: this week or the chosen day's week, one class left and none. Each wording on the normal screen; the plural
// ones («Te quedan 3…», «Esa semana te quedan…») are on the other Reservar boards.
const aviso = (week, on) => page({ week, days: { on }, body: list(on === 27 ? 'Viernes 27 de noviembre' : 'Lunes 30 de noviembre', '4 clases') });

// --- Día congelado ------------------------------------------------------
// FrozenDayCard is the screen's main card: what happened and the way to the freeze. The first day she can book is the screen's
// one solid button, under the card.
const congelado = (o) => [h('div', { style: `${P.HERO}padding:20px 20px 10px;display:flex;flex-direction:column;gap:8px`, 'data-c': 'tarjeta-principal' },
  h('span', `width:44px;height:44px;border-radius:22px;background:${C.blanco};color:${C.r600};display:inline-flex;align-items:center;justify-content:center`, icon('snow', 22)),
  tx('titulo-seccion', o.title, 'margin-top:4px'), tx('cuerpo', o.text),
  h('a', { style: `display:inline-flex;align-items:center;min-height:44px;align-self:flex-start;color:${C.blanco}`, href: '#' }, tx('enlace', 'Ver mi congelamiento'))), o.back && P.btn(o.back, { href: L.reservar })];
const diaCongelado = page({ days: { on: 27, locks: [27, 28, 29] }, body: congelado({ title: 'Viernes 27: plan congelado', text: 'Pediste congelar tu plan del vie 27 al dom 29 nov. Tu plan ahora vence el sáb 27 feb.', back: 'Ver clases del lunes 30' }) });

module.exports = [
  board('C03a-reservar-cargando-error.dc.html', 'C03a · Reservar · cargando', cargando),
  board('C03a2-reservar-error.dc.html', 'C03a2 · Reservar · error al cargar', error),
  board('C03b-reservar-filtro-vacio.dc.html', 'C03b · Reservar · filtro sin clases', filtroVacio),
  board('C03c-reservar-dia-vacio.dc.html', 'C03c · Reservar · día sin clases', diaVacio),
  board('C03d-reservar-otra-fecha.dc.html', 'C03d · Reservar · hoja «Elige otra fecha»', otraFecha),
  board('C03e-reservar-sucursal.dc.html', 'C03e · Reservar · elegir sucursal', elegirSucursal),
  board('C03f-reservar-aviso-semanal.dc.html', 'C03f · Reservar · aviso semanal: queda una clase esta semana', aviso('Te queda 1 clase esta semana', 27)),
  board('C03f2-reservar-aviso-semana-usada.dc.html', 'C03f2 · Reservar · aviso semanal: ya usó las clases de esta semana', aviso('Ya usaste tus clases de esta semana', 27)),
  board('C03f3-reservar-aviso-esa-semana-una-clase.dc.html', 'C03f3 · Reservar · aviso semanal: queda una clase esa semana', aviso('Esa semana te queda 1 clase', 30)),
  board('C03f4-reservar-aviso-esa-semana-usada.dc.html', 'C03f4 · Reservar · aviso semanal: ya usó las clases de esa semana', aviso('Ya usaste tus clases de esa semana', 30)),
  board('C03g-reservar-dia-congelado.dc.html', 'C03g · Reservar · día con plan congelado', diaCongelado),
];
Object.assign(module.exports, { vacio, OTRO, congelado, LATER, fechas });
