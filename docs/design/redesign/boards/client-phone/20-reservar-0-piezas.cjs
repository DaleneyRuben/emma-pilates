// Shared pieces of the Reservar boards (apps/client-mobile/src/booking/browse-*.tsx, frozen-day.tsx, session-row.tsx). It exports
// no boards of its own: the 20-reservar-* modules compose their states from these functions, on the composition of the reference
// Reservar (00-referencia.cjs): title, branch, day strip, the week's notice, the class type chips, the day heading and the rows.
// Capacity uses option 3's words, as the owner decided on 2026-12-01: free places in words («7 lugares»), the label «1 lugar» when one
// is left and «Llena» when none is; a dot under each day she has a booking on (lun 30 and mié 2, as in Mis reservas).
const { C, SOMBRA, RADIO, h, tx, icon } = require('../../kit/base.cjs');
const { screen } = require('../../kit/shell.cjs');
const P = require('../../kit/parts.cjs');
const S = require('../../kit/states.cjs');

const tabs = P.TABS.client;
const L = { reservar: 'C03-reservar.dc.html', detalle: 'C04-detalle-clase.dc.html', reservas: 'C05-mis-reservas.dc.html' };
const board = (section) => (file, title, html, covers) => ({ file, title, w: 390, h: 844, html, section, ...(covers ? { covers } : {}) });

// The branch: the picker from the second branch on (BranchPickerPill); with one branch a fixed line, no arrow, not tappable (BranchLine).
const branch = (fixed) => fixed
  ? h('div', { style: 'display:flex;align-items:center;gap:8px;min-height:44px', 'data-c': 'sucursal-fija' }, icon('pin', 16), tx('compacto-600', 'Sucursal: Achumani'))
  : P.select('Sucursal: Achumani');

// The day strip (DayStrip, DayStripOther). The kit's `days` has no lock and no «Otra» cell, so the strip is composed here in the
// same look: a frozen day carries a lock; «Otra» closes a strip wider than seven days and shows the day picked in the sheet.
const WEEK = [['Hoy', 27], ['sáb', 28], ['dom', 29], ['lun', 30], ['mar', 1], ['mié', 2], ['jue', 3]];
const cell = (d) => h('a', { style: `${d.dot ? 'position:relative;' : ''}display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;min-height:60px;padding:5px 0;box-sizing:border-box;border-radius:${RADIO.celda}px;text-decoration:none;${d.on ? `background:${C.r600};color:${C.blanco};` : `background:${C.blanco};color:${C.r600};`}box-shadow:${SOMBRA.disco}`, href: '#', 'data-sel': d.on ? '1' : undefined, 'aria-label': d.lock ? `${d.l} ${d.n}, congelado` : undefined },
  d.other ? (d.on ? tx('titulo-lista', String(d.n)) : tx('pastilla', 'Otra')) : [tx('pastilla', d.l), tx('titulo-lista', String(d.n)), d.lock && icon('lock', 12), d.dot && h('span', { style: `position:absolute;left:50%;bottom:5px;width:5px;height:5px;margin-left:-2.5px;border-radius:50%;background:${d.on ? C.blanco : C.r600}`, 'aria-hidden': 'true' })]);
// strip({ on: 27, locks: [1, 2], other: true, picked: 9, dots: [] }) — seven days (the default booking window), or six and «Otra» when the
// window is wider. `dots` lists the days with one of her bookings (BOOKED by default; [] for a client with none).
const BOOKED = [30, 2];
const strip = (o = {}) => {
  const list = WEEK.slice(0, o.other ? 6 : 7).map(([l, n]) => ({ l, n, on: o.on === n && !o.picked, lock: (o.locks || []).includes(n), dot: !(o.locks || []).includes(n) && (o.dots || BOOKED).includes(n) }));
  if (o.other) list.push({ other: true, on: !!o.picked, n: o.picked });
  return h('div', { style: 'display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:6px', 'data-c': 'tira-de-dias' }, list.map(cell));
};
const week = (text) => P.note('cal', P.b(text));
const legend = (text) => P.note('lock', text);
// The strip scrolls sideways: the last chip is cut mid-word by the screen edge, so it reads as one that peeks.
const TYPES = ['Todas', 'Cadillac', 'Mat Pilates', 'Barre', 'Reformer Pilates'];

// A class row (SessionRow → ClassRow): the hour first, the class, «Instructora · 50 min», and the free places at the end in option 3's
// words: «7 lugares», the solid label «1 lugar», or the label «Llena».
const libres = (free) => (free === 0 ? P.pill('Llena') : free === 1 ? P.pill('1 lugar', 'solid') : tx('compacto-600', `${free} lugares`, 'white-space:nowrap'));
const cls = (hour, type, trainer, booked, cap = 12) => h('a', { style: `display:flex;align-items:center;gap:10px;padding:10px 12px;min-height:48px;text-decoration:none;color:${C.r600}`, href: L.detalle, 'data-c': 'fila' }, P.thumb(type),
  h('span', 'flex:1;min-width:0;display:flex;flex-direction:column;gap:1px', tx('titulo-lista', hour), tx('compacto-600', type), tx('secundario', `${trainer} · 50 min`)),
  libres(cap - booked), icon('chev', 16));
const DAY = [cls('09:00', 'Cadillac', 'Daniela Ortiz', 5), cls('10:00', 'Reformer Pilates', 'Andrea Suárez', 12), cls('11:00', 'Mat Pilates', 'Daniela Ortiz', 7), cls('12:00', 'Mat Pilates', 'Camila Rojas', 4)];
const list = (day, count, rows = DAY) => [P.sec(day, count), P.rows(rows)];

// page({ fixed, days, legend, week, sheet, chip, body, over }) — one Reservar screen; `week: null` leaves the notice out.
const page = (o = {}) => screen({ tabs, on: 1, gap: 10, over: o.over, body: [P.title('Reservar'), branch(o.fixed), strip(o.days || { on: 27 }), o.legend && legend(o.legend),
  o.week !== null && week(o.week || 'Te quedan 3 clases esta semana'), o.sheet, P.chips(TYPES, o.chip || 0), o.body] });

module.exports = [];
Object.assign(module.exports, { tabs, L, board, branch, strip, BOOKED, libres, cell, week, legend, cls, DAY, list, page, TYPES, P, S, h, tx, icon, C, RADIO, screen });
