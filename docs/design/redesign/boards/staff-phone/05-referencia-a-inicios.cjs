// Reference boards of the staff app on a phone, second batch · the home of each remaining role: the nutritionist's «Mi agenda»
// (nutritionist/nutritionist-agenda-screen.tsx), the assistant's «Hoy» (assistant/today-screen.tsx) and the coordinator's first
// tab, «Buscar clienta» before a search (assistant/client-search-screen.tsx: role-tabs.tsx opens her on Clientas).
const X = require('./05-referencia-0-piezas.cjs');
const { F, TABS, P, S, C, h, tx, icon, screen } = X;
const board = X.board('Referencia · inicio de cada rol');

// --- Nutricionista · Mi agenda ----------------------------------------------------------------------------------------------------
// NextAppointment: the next appointment is the screen's main card, with her initials, «Escribirle por WhatsApp» as the white
// button and «Cancelar evaluación» inside while it has not started. LaterAppointmentCard: one white card per later appointment.
const cita = X.main([tx('etiqueta', 'Próxima cita'), tx('titulo-seccion', 'Hoy · 10:30'),
  h('div', 'display:flex;align-items:center;gap:12px;margin-top:8px', X.ini('IA'), h('div', 'display:flex;flex-direction:column;gap:1px;min-width:0', tx('titulo-fila', 'Isabel Arce'), tx('secundario', 'Primera evaluación · 45 min · Pagada'))),
  h('div', 'margin-top:10px', P.btn('Escribirle por WhatsApp', { kind: 'white', icon: 'chat', href: '#' })),
  h('a', { style: `display:inline-flex;align-items:center;justify-content:center;min-height:44px;align-self:center;color:${C.blanco}`, href: '#' }, tx('enlace', 'Cancelar evaluación'))],
{ fig: 'side_w.png', figO: { top: 4, w: 132, right: -14 }, pad: '20px 20px 4px', tall: true });
// agenda-later-card.tsx:36-45: the hour with the length under it, then her name and the kind of appointment; no initials. A card
// for another day leads with the day beside the hour, so it never reads as today's.
const despues = (when, name, meta) => P.card([h('div', { style: 'display:flex;align-items:center;gap:16px;padding:12px 14px', 'data-c': 'fila' },
  h('span', 'display:flex;flex-direction:column;gap:2px;flex-shrink:0', tx('titulo-lista', when, 'white-space:nowrap'), tx('secundario', '45 min')),
  h('span', 'flex:1;min-width:0;display:flex;flex-direction:column;gap:1px', tx('titulo-fila', name), tx('secundario', meta))),
X.raya(), h('div', 'padding:0 14px;display:flex', P.link('Cancelar evaluación', { center: false }))], 'overflow:hidden', { 'data-c': 'cita' });
const nutri = screen({ tabs: TABS.nutritionist, on: 0, gap: 10, body: [X.head('Nutricionista · Viernes 27 de noviembre', 'Hola, Gabriela', '1'), cita,
  P.sec('Después'), despues('11:15', 'Lucía Fernández', 'Hoy · Seguimiento · Pagada'), despues('lun 30 nov · 09:00', 'Sofía Guzmán', 'Seguimiento')] });

// --- Asistente · Hoy -----------------------------------------------------------------------------------------------------------------
// TodayScreen: the client search and «Crear clienta nueva» on top, the next class at the branch with who is coming (TodayHero,
// HeroAttendees), what is still to do (TodayPending) and the classes after it («Más tarde»).
const proxima = X.main([X.entre(tx('etiqueta', 'Próxima'), P.pill('3 de 8', 'white')), tx('titulo-seccion', '11:00 · Cadillac'), P.heroLine('user', 'Daniela Ortiz · 50 min'),
  h('div', { style: 'display:flex;gap:6px;margin-top:8px', role: 'img', 'aria-label': 'Vienen Mariana Peña, Paola Méndez y Sofía Guzmán' }, ['MP', 'PM', 'SG'].map((t) => X.ini(t, 32)))],
{ fig: 'plank_w.png', figO: { top: 46, w: 112, right: 4 }, pad: '14px 20px 18px' });
const hoy = screen({ tabs: TABS.assistant, on: 0, gap: 8, body: [X.head('Asistente · Viernes 27 de noviembre', 'Hoy en Achumani', '3'), X.buscador(), X.crear({ small: true }), proxima,
  P.sec('Pendientes'), P.rows([{ pad: 6, icon: 'doc', title: 'Facturas por subir', sub: '4 facturas pendientes', right: '4', href: '#' }, { pad: 6, icon: 'lock', title: 'Cerrar caja', sub: 'Al final del día', href: F.caja }]),
  P.sec('Más tarde'), P.rows([X.cls({ hour: '18:00', type: 'Mat Pilates', sub: 'Daniela Ortiz · 50 min', places: '5 de 8' })])] });

// --- Coordinadora · Buscar clienta (antes de buscar) ---------------------------------------------------------------------------------
// ClientSearchShortcuts: one white card with «Nueva clienta» and «Facturas por subir». The coordinator holds every branch, so
// her capsule names the role alone. Her «Para contactar» tab carries the count of the list (K01: 4 clientas).
const coord = X.barraCoord(screen({ tabs: TABS.coordinator, on: 0, gap: 12, over: X.tabCount(4), body: [X.head('Coordinadora', 'Buscar clienta', '2'), X.buscador(),
  P.rows([{ icon: 'plus', title: 'Nueva clienta', sub: 'Crea su ficha si aún no está', href: '#' }, { icon: 'doc', title: 'Facturas por subir', pill: ['4'], href: '#' }])] }));

module.exports = [
  board(F.nutri, 'N01 · Mi agenda · próxima cita y después', nutri),
  board(F.hoy, 'S01 · Hoy · próxima clase, pendientes y más tarde', hoy),
  board(F.coord, 'C04 · Buscar clienta · coordinadora, antes de buscar', coord),
];
