// Reference boards of the staff app on a tablet, second batch · the home of each remaining role. Words and sample as the phone
// boards E-N01, E-S01 and E-C04 (staff-phone/05-referencia-a-inicios.cjs).
// N01T · nutritionist/nutritionist-agenda-screen.tsx:142 and :201 — the next appointment and «Después» in a centred column of
//   560 (`tablet: { alignSelf: "center", maxWidth: 560 }`); the header stays on the screen's edges.
// S01T · assistant/today-screen.tsx:117 — the whole day inside `CenteredCard maxWidth={640}`: the search, «Crear clienta nueva»,
//   the next class, «Pendientes» and «Más tarde». Tapping a client here opens Clientas with her file in the panel (:66-73).
// C04T · assistant/client-search-screen.tsx:84-93 — Clientas is list and detail for every role that holds it (assistant-workspace.tsx
//   `split = useIsTablet()`): the header, the search and the shortcuts in the 360 pt panel; nothing chosen yet, so the right
//   panel holds client-panel.tsx:54-65's EmptyState `panel`.
const Y = require('./05-referencia-0-piezas.cjs');
const { X, F, TABS, P, C, h, tx, raiz, head, columna } = Y;
const board = Y.board('Referencia · inicio de cada rol en tablet');

// --- Nutricionista · Mi agenda ----------------------------------------------------------------------------------------------------
const cita = X.main([tx('etiqueta', 'Próxima cita'), tx('titulo-seccion', 'Hoy · 10:30'),
  h('div', 'display:flex;align-items:center;gap:12px;margin-top:8px', X.ini('IA'), h('div', 'display:flex;flex-direction:column;gap:1px;min-width:0', tx('titulo-fila', 'Isabel Arce'), tx('secundario', 'Primera evaluación · 45 min · Pagada'))),
  h('div', 'margin-top:12px', P.btn('Escribirle por WhatsApp', { kind: 'white', icon: 'chat', href: '#' })),
  h('a', { style: `display:inline-flex;align-items:center;justify-content:center;min-height:44px;align-self:center;color:${C.blanco}`, href: '#' }, tx('enlace', 'Cancelar evaluación'))],
{ fig: 'side_w.png', figO: { top: 2, w: 150, right: 6 }, pad: '22px 24px 6px', tall: true });
// agenda-later-card.tsx:36-45: the hour with the length under it, then her name and the kind of appointment; no initials. A card
// for another day leads with the day beside the hour, so it never reads as today's.
const despues = (when, name, meta) => P.card([h('div', { style: 'display:flex;align-items:center;gap:16px;padding:12px 14px', 'data-c': 'fila' },
  h('span', 'display:flex;flex-direction:column;gap:2px;flex-shrink:0', tx('titulo-lista', when, 'white-space:nowrap'), tx('secundario', '45 min')),
  h('span', 'flex:1;min-width:0;display:flex;flex-direction:column;gap:1px', tx('titulo-fila', name), tx('secundario', meta))),
X.raya(), h('div', 'padding:0 14px;display:flex', P.link('Cancelar evaluación', { center: false }))], 'overflow:hidden', { 'data-c': 'cita' });
const nutri = raiz({ tabs: TABS.nutritionist, on: 0, body: [head('Nutricionista · Viernes 27 de noviembre', 'Hola, Gabriela', '1'), columna(560, [cita,
  P.sec('Después'), despues('11:15', 'Lucía Fernández', 'Hoy · Seguimiento · Pagada'), despues('lun 30 nov · 09:00', 'Sofía Guzmán', 'Seguimiento')])] });

// --- Asistente · Hoy -----------------------------------------------------------------------------------------------------------------
const proxima = X.main([X.entre(tx('etiqueta', 'Próxima'), P.pill('3 de 8', 'white')), tx('titulo-seccion', '11:00 · Cadillac'), P.heroLine('user', 'Daniela Ortiz · 50 min'),
  h('div', { style: 'display:flex;gap:6px;margin-top:10px', role: 'img', 'aria-label': 'Vienen Mariana Peña, Paola Méndez y Sofía Guzmán' }, ['MP', 'PM', 'SG'].map((t) => X.ini(t, 32)))],
{ fig: 'plank_w.png', figO: { top: 44, w: 132, right: 30 }, pad: '16px 24px 20px', tall: true });
const hoy = raiz({ tabs: TABS.assistant, on: 0, body: [head('Asistente · Viernes 27 de noviembre', 'Hoy en Achumani', '3'), columna(640, [X.buscador(), X.crear({ small: true }), proxima,
  P.sec('Pendientes'), P.rows([{ pad: 6, icon: 'doc', title: 'Facturas por subir', sub: '4 facturas pendientes', right: '4', href: '#' }, { pad: 6, icon: 'lock', title: 'Cerrar caja', sub: 'Al final del día', href: F.caja }]),
  P.sec('Más tarde'), P.rows([X.cls({ hour: '18:00', type: 'Mat Pilates', sub: 'Daniela Ortiz · 50 min', places: '5 de 8' })])])] });

// --- Coordinadora · Buscar clienta (antes de buscar) ---------------------------------------------------------------------------------
const coord = Y.barraCoord(raiz({ tabs: TABS.coordinator, on: 0, over: Y.tabCount(4), body: Y.dividida(
  [head('Coordinadora', 'Buscar clienta', '2'), X.buscador(),
    P.rows([{ icon: 'plus', title: 'Nueva clienta', sub: 'Crea su ficha si aún no está', href: '#' }, { icon: 'doc', title: 'Facturas por subir', pill: ['4'], href: '#' }])],
  Y.elige('user', 'Selecciona una clienta para ver sus detalles', 'Busca por nombre, teléfono o correo en el panel izquierdo. Su ficha se abrirá aquí, sin perder la lista.')) }));

module.exports = [
  board(F.nutri, 'N01T · Mi agenda · próxima cita y después', nutri, ['ET-A-11']),
  board(F.hoy, 'S01T · Hoy · próxima clase, pendientes y más tarde', hoy, ['ET-A-14']),
  board(F.coord, 'C04T · Buscar clienta · coordinadora, nada elegido', coord),
];
