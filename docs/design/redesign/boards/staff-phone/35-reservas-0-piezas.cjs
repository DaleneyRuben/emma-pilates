// Shared pieces of the staff's booking boards on a phone (35-reservas-*.cjs): «Reservar una clase» for a client, the class detail,
// «Reservas de …» with its history, and «Reprogramar clase». It exports no boards. Conventions are those of the approved E-R01
// (05-referencia-b-clientas.cjs): the banner of whose behalf she acts on, the branch, the week, the class types, the next class as
// the main card and the rest of the day as rows. Copy follows apps/staff-mobile/src/assistant (browse-sessions-screen.tsx,
// assistant-session-detail-screen.tsx, capacity-summary.tsx, client-banner.tsx, client-bookings-screen.tsx, client-records-header.tsx,
// client-history-screen.tsx, assistant-reschedule-screen.tsx), ui/session-time.ts and mobile-core's booking pieces.
// Sample, Friday 27 November 2026 at 09:41. Achumani today: 08:00 Mat 4 de 8 and 09:00 Reformer 8 de 8 have started; 11:00 Cadillac
// 3 de 8 (79 min away: «Próxima») and 18:00 Mat Pilates 5 de 8 («Quedan 3 lugares»), both Daniela Ortiz. Achumani on sáb 28: 08:00
// Reformer Pilates (Andrea Suárez, full, 2 waiting), 09:00 Reformer Pilates 6 de 8 and 10:00 Mat Pilates 0 de 8 (Daniela, as E-I03), 11:00 Mat Pilates (Andrea).
// Norte has no class left today (E-S02). The studio's cancellation
// window is 2 h 30, so only a booking before 12:11 today offers «Reprogramar». Lucía Fernández (24 classes, E-C08) has lun 30 09:00
// Mat, mié 2 dic 18:30 Reformer at Norte and vie 4 dic 09:00 Mat booked.
const X = require('./05-referencia-0-piezas.cjs');
const R = require('../client-phone/25-mis-reservas-0-piezas.cjs');
const V = require('../client-phone/20-reservar-0-piezas.cjs');
const U = require('../client-phone/55-cuenta-0-piezas.cjs');
const K = require('./15-instructora-0-piezas.cjs');

const { F, TABS, P, S, C, SOMBRA, RADIO, T, h, tx, icon, screen } = X;
const N = { ficha: F.ficha, reservar: F.reservar, detalle: 'E-R03.dc.html', reservas: 'E-R07.dc.html', historial: 'E-R10.dc.html', reprogramar: 'E-R12.dc.html' };

// --- the banner and the task frame ------------------------------------------------------------------------------------------------
// ClientBanner: her initials, «Reservando para **Lucía Fernández**» and the quiet tail («24 clases disponibles»).
const para = (ini, name, o = {}) => P.card([P.avatar(ini), tx('compacto', `${o.action || 'Reservando para'} ${P.b(name)}${o.detail ? ` · ${o.detail}` : ''}`, 'flex:1;min-width:0', { raw: true })], 'display:flex;align-items:center;gap:10px;padding:8px 12px', { 'data-c': 'para-quien' });
// A task (no tab bar): the way back and the title, or the way back alone when the main card names the screen (the class detail).
const tarea = (o) => (o.title ? X.K.tarea(o) : screen({ deco: 'none', bg: X.K.BG, gap: o.gap ?? 10, over: o.over, body: [h('div', { style: 'display:flex', 'data-c': 'encabezado' }, X.volver(o.back, o.href)), o.body] }));

// --- Reservar una clase -----------------------------------------------------------------------------------------------------------------
const sucursal = (name = 'Achumani') => h('a', { style: `display:inline-flex;align-items:center;gap:8px;min-height:44px;padding:0 14px;box-sizing:border-box;border-radius:999px;background:${C.blanco};color:${C.r600};text-decoration:none;align-self:flex-start;box-shadow:${SOMBRA.disco}`, href: '#', 'data-c': 'selector-de-lista' },
  icon('pin', 16), tx('compacto', `Sucursal ${P.b(name)}`, '', { raw: true }), icon('down', 16));
const SEMANA = [['Hoy', 27], ['sáb', 28], ['dom', 29], ['lun', 30], ['mar', 1], ['mié', 2], ['jue', 3]];
// dias(on, { otra, picked }) — the week of E-R01; a booking window wider than seven days keeps six days and «Otra» (DayStripAction).
const dias = (on = 27, o = {}) => (o.otra ? h('div', { style: 'display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:6px', 'data-c': 'tira-de-dias' }, [...SEMANA.slice(0, 6).map(([l, n]) => V.cell({ l, n, on: n === on })), V.cell({ other: true, on: !!o.picked, n: o.picked })])
  : P.days(SEMANA.map(([l, n]) => ({ l, n, on: n === on }))));
// FilterChips as E-R01 spaces them; `scrolled` draws the strip moved left so a later chip that is chosen shows whole.
const TIPOS = ['Todas', 'Cadillac', 'Mat Pilates', 'Reformer Pilates'];
const tipos = (on = 0, scrolled) => { const html = P.chips(TIPOS, on).replace('display:flex;gap:6px;', `display:flex;gap:12px;${scrolled ? `margin-left:-${scrolled}px;` : ''}`);
  return scrolled ? h('div', { style: 'margin:0 -16px;padding-left:16px;overflow:hidden', 'data-asoma': '1' }, html) : html; };
// TodayHero: the eyebrow, the hour and class, where and with whom, the places (or the few-places warning) as its one label.
const proxima = (o) => X.main([tx('etiqueta', o.ey || 'Próxima'), tx('titulo-seccion', o.title), P.heroLine('pin', o.detail),
  h('div', 'display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:10px', P.pill(o.places, 'white'), icon('chev', 18))],
{ fig: o.fig || 'plank_w.png', figO: o.figO || { top: 10, w: 104, right: 14 }, href: N.detalle });
const CAD11 = { title: '11:00 · Cadillac', detail: 'Achumani · Daniela Ortiz', places: '3 de 8' };
const M18 = X.cls({ hour: '18:00', type: 'Mat Pilates', sub: 'Daniela Ortiz', note: 'Quedan 3 lugares', places: '5 de 8', href: N.detalle });
// reservar({ who, branch, on, otra, picked, chip, scrolled, body, over }) — the task as E-R01 orders it, then `body` for the day.
const reservar = (o = {}) => tarea({ title: 'Reservar una clase', back: o.back || 'Lucía Fernández', href: N.ficha, over: o.over, body: [o.who || para('LF', 'Lucía Fernández'), sucursal(o.branch), dias(o.on, o), tipos(o.chip, o.scrolled), ...(o.body || [])] });
// An empty day: the illustration, the sentence and the way on (StateScreen «inList»).
const vacio = (title, text, action) => S.empty({ fig: 'side.png', title, text, action: P.btn(action, { href: '#' }) });

// --- Detalle de clase ---------------------------------------------------------------------------------------------------------------------
// CapacitySummary: when, the class, «Completa» on a white label when full, the free places and a white bar of the booked share.
const capacidad = (o) => X.main([tx('etiqueta', o.when), tx('titulo-seccion', o.type), o.full && h('div', 'align-self:flex-start;margin-top:4px', P.pill('Completa', 'white')),
  h('div', 'display:flex;align-items:baseline;flex-wrap:wrap;gap:4px 10px;margin-top:6px', tx('cifra-grande', String(o.free)), tx('destacado', `lugares libres de 8${o.waiting ? ` · ${o.waiting} en espera` : ''}`)),
  h('div', { style: `height:8px;border-radius:4px;background:${C.r500};overflow:hidden;margin-top:8px`, role: 'img', 'aria-label': `${8 - o.free} de 8 reservados` }, h('span', `display:block;height:100%;width:${((8 - o.free) / 8) * 100}%;background:${C.blanco}`))], { pad: '18px 20px 20px', tall: true });
// The trainer with her initials and role, the branch, the time with its length (IconRowGroup).
const hechos = (o) => P.rows([{ initials: o.ini || 'DO', title: o.trainer || 'Daniela Ortiz', sub: 'Instructora', chev: false }, { icon: 'pin', title: `Sucursal ${o.branch || 'Achumani'}`, chev: false }, { icon: 'clock', title: o.range, right: '50 minutos', chev: false }]);
const centro = (text) => tx('secundario', text, 'text-align:center');
const aviso = (text) => h('div', { role: 'alert' }, K.aviso(text));
const DESCUENTA = 'Se descuenta 1 clase de su plan. Le avisamos por notificación.';
// detalle({ who, cls: { when, type, free, waiting, full, range, trainer, ini, branch }, foot }) — the foot ends the content (rule 27).
const detalle = (o) => tarea({ back: 'Reservar una clase', href: N.reservar, body: [o.who, capacidad(o.cls), hechos(o.cls), h('div', { style: 'display:flex;flex-direction:column;gap:8px;margin-top:4px', 'data-c': 'pie-de-accion' }, o.foot)] });
const HOY18 = { when: 'Viernes 27 de noviembre · 18:00', type: 'Mat Pilates', free: 3, range: '18:00 – 18:50' };
const SAB08 = { when: 'Sábado 28 de noviembre · 08:00', type: 'Reformer Pilates', free: 0, full: true, waiting: 2, range: '08:00 – 08:50', trainer: 'Andrea Suárez', ini: 'AS' };
const LUCIA24 = () => para('LF', 'Lucía Fernández', { detail: '24 clases disponibles' });

// --- Reservas de … ------------------------------------------------------------------------------------------------------------------------
// ClientRecordsHeader: back to her file, «Reservas de Lucía», Próximas | Historial; the file's tab stays open (Clientas).
const registros = (o) => screen({ tabs: TABS.assistant, on: 1, gap: 10, deco: 'none', over: o.over, body: [P.title(`Reservas de ${o.first || 'Lucía'}`, { back: o.name || 'Lucía Fernández', href: N.ficha }),
  P.seg(['Próximas', 'Historial'], o.hist ? 1 : 0, [N.reservas, N.historial]), o.failure && aviso(o.failure), ...o.body] });
// A booking card: the date standing alone (weekday and day), the class, its line, «En lista de espera», «Solo en tus sucursales»,
// then the card's action after a hairline, right-aligned; an action that is off keeps its words without the underline.
const reserva = (o) => P.card([h('div', 'display:flex;align-items:flex-start;gap:12px;padding:14px 16px 10px',
  h('span', 'width:44px;display:flex;flex-direction:column;align-items:center;flex-shrink:0', tx('pastilla', o.wd), tx('cifra', String(o.d))),
  h('span', 'flex:1;min-width:0;display:flex;flex-direction:column;align-items:flex-start;gap:4px', tx('titulo-fila', o.type), tx('secundario', o.line), o.wait && P.pill('En lista de espera'), o.locked && tx('secundario', 'Solo en tus sucursales'))),
h('div', `border-top:1px solid ${C.r100};display:flex;justify-content:flex-end`, o.locked ? h('span', { style: 'display:inline-flex;align-items:center;min-height:44px;padding:0 12px', 'aria-disabled': 'true' }, tx('boton-chico', o.action)) : h('a', { style: `display:inline-flex;align-items:center;min-height:44px;padding:0 12px;color:${C.r600}`, href: o.href || '#' }, tx('enlace', o.action)))], 'overflow:hidden', { 'data-c': 'reserva' });
const B = {
  hoy: { wd: 'Hoy', d: 27, type: 'Mat Pilates', line: '18:00 – 18:50 · Daniela Ortiz · Achumani', action: 'Cancelar reserva', href: 'E-R08.dc.html' },
  espera: { wd: 'Sáb', d: 28, type: 'Reformer Pilates', line: '08:00 – 08:50 · Andrea Suárez · Achumani', wait: true, action: 'Salir de la lista' },
  lun: { wd: 'Lun', d: 30, type: 'Mat Pilates', line: '09:00 – 09:50 · Daniela Ortiz · Achumani', action: 'Cancelar reserva' },
  norte: { wd: 'Mié', d: 2, type: 'Reformer Pilates', line: '18:30 – 19:20 · Camila Rojas · Norte', locked: true, action: 'Cancelar reserva' },
  vie: { wd: 'Vie', d: 4, type: 'Mat Pilates', line: '09:00 – 09:50 · Daniela Ortiz · Achumani', action: 'Cancelar reserva' },
};
const lista = (keys) => h('div', 'display:flex;flex-direction:column;gap:10px', keys.map((k) => reserva(B[k])));

module.exports = [];
Object.assign(module.exports, { X, R, V, U, K, N, para, tarea, sucursal, dias, tipos, proxima, CAD11, M18, reservar, vacio, capacidad, hechos, centro, aviso, DESCUENTA, detalle, HOY18, SAB08, LUCIA24, registros, reserva, B, lista, F, TABS, P, S, C, SOMBRA, RADIO, T, h, tx, icon, screen });
